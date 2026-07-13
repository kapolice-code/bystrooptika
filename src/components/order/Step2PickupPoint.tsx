"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Loader2, List, Map as MapIcon, LocateFixed } from "lucide-react";
import {
  getPickupPointsStub,
  type PickupPointStub,
} from "@/lib/lens-catalog-items";
import { haversineKm, type PickupPointData } from "@/lib/pickup-points";
import { cn } from "@/lib/utils";

export type Step2Data = {
  deliveryProvider: "yandex" | "cdek";
  city: string;
  pickupPointId: string | null;
  pickupPointName: string | null;
  pickupPointAddress: string | null;
  pickupPointLat?: number | null;
  pickupPointLng?: number | null;
};

type Props = {
  data: Step2Data;
  onChange: (data: Step2Data) => void;
  onNext: () => void;
  onBack: () => void;
};

type UiPoint = {
  id: string;
  name: string;
  address: string;
  hours: string | null;
  lat: number;
  lng: number;
  distanceKm: number | null;
};

/** Центры крупных городов для расчёта расстояния до пунктов. */
const CITY_CENTERS: Record<string, [number, number]> = {
  москва: [55.7558, 37.6173],
  "санкт-петербург": [59.9343, 30.3351],
  спб: [59.9343, 30.3351],
  питер: [59.9343, 30.3351],
};

const YANDEX_KEY = process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY ?? "";

// ── Минимальные типы Яндекс.Карт (используемое подмножество) ──
type YPlacemark = unknown;
type YMap = {
  geoObjects: { add: (o: YPlacemark) => void; removeAll: () => void };
  setCenter: (
    coords: [number, number],
    zoom?: number,
    opts?: Record<string, unknown>,
  ) => void;
  setBounds: (
    bounds: [[number, number], [number, number]],
    opts?: Record<string, unknown>,
  ) => void;
  destroy: () => void;
};
type YGeocodeResult = {
  geoObjects: {
    get: (i: number) =>
      | {
          getLocalities?: () => string[];
          getAdministrativeAreas?: () => string[];
          getAddressLine?: () => string;
        }
      | undefined;
  };
};
type YMaps = {
  ready: (cb: () => void) => void;
  geocode: (
    request: string | [number, number],
    opts?: Record<string, unknown>,
  ) => PromiseLike<YGeocodeResult>;
  Map: new (
    el: HTMLElement,
    state: { center: [number, number]; zoom: number; controls?: string[] },
    opts?: Record<string, unknown>,
  ) => YMap;
  Placemark: new (
    coords: [number, number],
    props: Record<string, unknown>,
    opts: Record<string, unknown>,
  ) => YPlacemark & {
    events: { add: (e: string, cb: () => void) => void };
  };
};

declare global {
  interface Window {
    ymaps?: YMaps;
  }
}

let ymapsPromise: Promise<YMaps> | null = null;

function loadYmaps(): Promise<YMaps> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.ymaps) return Promise.resolve(window.ymaps);
  if (ymapsPromise) return ymapsPromise;

  ymapsPromise = new Promise<YMaps>((resolve, reject) => {
    const existing = document.getElementById("yandex-maps-script");
    const onReady = () => {
      if (window.ymaps) window.ymaps.ready(() => resolve(window.ymaps as YMaps));
      else reject(new Error("ymaps not available"));
    };
    if (existing) {
      existing.addEventListener("load", onReady);
      existing.addEventListener("error", () =>
        reject(new Error("script error")),
      );
      return;
    }
    const script = document.createElement("script");
    script.id = "yandex-maps-script";
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(
      YANDEX_KEY,
    )}&lang=ru_RU`;
    script.async = true;
    script.onload = onReady;
    script.onerror = () => reject(new Error("script error"));
    document.head.appendChild(script);
  });
  return ymapsPromise;
}

export function Step2PickupPoint({ data, onChange, onNext, onBack }: Props) {
  const [points, setPoints] = useState<PickupPointData[]>([]);
  const [usingStub, setUsingStub] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"map" | "list">("list");
  const [mapError, setMapError] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  // ── Геолокация пользователя ──
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [geoStatus, setGeoStatus] = useState<
    "idle" | "loading" | "granted" | "denied" | "unsupported"
  >("idle");

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<YMap | null>(null);
  const ymapsRef = useRef<YMaps | null>(null);

  // Всегда актуальные data/onChange для использования в стабильных колбэках.
  const dataRef = useRef(data);
  dataRef.current = data;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // ── Загрузка точек из API при смене провайдера / города / геолокации ──
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setFetchError(null);
      try {
        const params = new URLSearchParams({
          provider: data.deliveryProvider,
        });
        if (data.city.trim()) params.set("city", data.city.trim());
        if (userCoords) {
          params.set("lat", String(userCoords[0]));
          params.set("lng", String(userCoords[1]));
        }

        const res = await fetch(`/api/pickup-points?${params.toString()}`);
        const json = (await res.json()) as { points?: PickupPointData[] };
        if (cancelled) return;
        const list = json.points ?? [];
        if (list.length > 0) {
          setPoints(list);
          setUsingStub(false);
        } else {
          setPoints([]);
          setUsingStub(true);
        }
      } catch {
        if (cancelled) return;
        setPoints([]);
        setUsingStub(true);
        setFetchError("Не удалось загрузить пункты выдачи, показываем примерные");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [data.deliveryProvider, data.city, userCoords]);

  const cityCenter = useMemo<[number, number] | null>(() => {
    const key = data.city.trim().toLowerCase();
    if (key && CITY_CENTERS[key]) return CITY_CENTERS[key];
    return null;
  }, [data.city]);

  // Точка отсчёта расстояний: приоритет — координаты пользователя, затем центр города.
  const distanceOrigin = userCoords ?? cityCenter;
  const distanceFromUser = !!userCoords;

  // ── Формирование отображаемого списка (фильтр по городу + расстояние + сортировка) ──
  const uiPoints = useMemo<UiPoint[]>(() => {
    // Фильтр по городу применяем, только если он введён вручную.
    // При известной геолокации и пустом городе показываем всё, сортируя по близости.
    const cityKey = data.city.trim().toLowerCase();

    let base: UiPoint[];
    if (usingStub) {
      const stub: PickupPointStub[] = getPickupPointsStub(
        data.city,
        data.deliveryProvider,
      );
      base = stub.map((p) => ({
        id: p.id,
        name: p.name,
        address: p.address,
        hours: p.hours,
        lat: p.lat,
        lng: p.lng,
        distanceKm: null,
      }));
    } else {
      const filtered = cityKey
        ? points.filter((p) => p.city.toLowerCase().includes(cityKey))
        : points;
      base = filtered.map((p) => ({
        id: p.id,
        name: p.address,
        address: p.address,
        hours: p.workHours,
        lat: p.latitude,
        lng: p.longitude,
        distanceKm: null,
      }));
    }

    // Расстояние считаем ТОЛЬКО от реальной точки отсчёта (координаты пользователя
    // или центр введённого города). Иначе (напр. центроид разных городов) получались
    // бессмысленные «300+ км» — поэтому без origin расстояние не показываем.
    if (distanceOrigin) {
      for (const p of base) {
        p.distanceKm = haversineKm(
          distanceOrigin[0],
          distanceOrigin[1],
          p.lat,
          p.lng,
        );
      }
      base.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }
    return base;
  }, [points, usingStub, data.city, data.deliveryProvider, distanceOrigin]);

  // ── Реверс-геокодинг координат в название города (через Яндекс) ──
  const fillCityFromCoords = useCallback((lat: number, lng: number) => {
    const run = (ymaps: YMaps) => {
      try {
        ymaps
          .geocode([lat, lng], { kind: "locality", results: 1 })
          .then((res) => {
            const obj = res.geoObjects.get(0);
            const city =
              obj?.getLocalities?.()[0] ||
              obj?.getAdministrativeAreas?.()[0] ||
              "";
            if (city) {
              onChangeRef.current({ ...dataRef.current, city });
            }
          });
      } catch {
        /* реверс-геокодинг не критичен — просто оставляем поле пустым */
      }
    };
    if (ymapsRef.current) run(ymapsRef.current);
    else loadYmaps().then(run).catch(() => {});
  }, []);

  // ── Запрос геолокации (только по явному клику, с понятным контекстом) ──
  const requestLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus("unsupported");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserCoords([latitude, longitude]);
        setGeoStatus("granted");
        // Заполняем поле «Ваш город» найденным населённым пунктом.
        fillCityFromCoords(latitude, longitude);
      },
      () => {
        // Отказ / таймаут / недоступно — тихо переключаемся на ручной ввод.
        setGeoStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }, [fillCityFromCoords]);

  // Центрируем карту на пользователе, когда получили координаты.
  useEffect(() => {
    if (!userCoords || !mapReady || !mapRef.current) return;
    mapRef.current.setCenter(userCoords, 12, { duration: 300 });
  }, [userCoords, mapReady]);

  const selectPoint = useCallback(
    (p: UiPoint) => {
      onChange({
        ...data,
        pickupPointId: p.id,
        pickupPointName: p.name,
        pickupPointAddress: p.address,
        pickupPointLat: p.lat,
        pickupPointLng: p.lng,
      });
    },
    [data, onChange],
  );

  // ── Инициализация карты ──
  useEffect(() => {
    if (!YANDEX_KEY) {
      setMapError(true);
      return;
    }
    let cancelled = false;
    loadYmaps()
      .then((ymaps) => {
        if (cancelled || !mapContainerRef.current) return;
        ymapsRef.current = ymaps;
        const center = cityCenter ?? [55.7558, 37.6173];
        mapRef.current = new ymaps.Map(
          mapContainerRef.current,
          {
            center,
            zoom: 10,
            controls: ["zoomControl"],
          },
          { suppressMapOpenBlock: true },
        );
        setMapReady(true);
      })
      .catch(() => {
        if (!cancelled) setMapError(true);
      });
    return () => {
      cancelled = true;
      if (mapRef.current) {
        try {
          mapRef.current.destroy();
        } catch {
          /* noop */
        }
        mapRef.current = null;
      }
      setMapReady(false);
    };
    // Карту создаём один раз; метки обновляем в отдельном эффекте.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Обновление меток при изменении точек / выбора ──
  useEffect(() => {
    const ymaps = ymapsRef.current;
    const map = mapRef.current;
    if (!ymaps || !map || !mapReady) return;

    map.geoObjects.removeAll();

    if (userCoords) {
      const me = new ymaps.Placemark(
        userCoords,
        { hintContent: "Вы здесь" },
        { preset: "islands#geolocationIcon" },
      );
      map.geoObjects.add(me);
    }

    for (const p of uiPoints) {
      const isSelected = data.pickupPointId === p.id;
      const placemark = new ymaps.Placemark(
        [p.lat, p.lng],
        {
          balloonContentHeader: p.name,
          balloonContentBody: p.hours ?? "",
          hintContent: p.address,
        },
        {
          preset: isSelected
            ? "islands#redDotIcon"
            : "islands#blueDotIcon",
        },
      );
      placemark.events.add("click", () => selectPoint(p));
      map.geoObjects.add(placemark);
    }

    const selected = uiPoints.find((p) => p.id === data.pickupPointId);
    const cityTyped = data.city.trim().length > 0;

    if (selected) {
      map.setCenter([selected.lat, selected.lng], 13, { duration: 300 });
    } else if (userCoords) {
      // Центрируемся на пользователе — ближайшие пункты уже отсортированы сверху.
      map.setCenter(userCoords, 12, { duration: 300 });
    } else if (cityCenter) {
      map.setCenter(cityCenter, 11, { duration: 300 });
    } else if (cityTyped && uiPoints.length > 0) {
      // Введён город без известного центра — подгоняем карту под найденные точки.
      const lats = uiPoints.map((p) => p.lat);
      const lngs = uiPoints.map((p) => p.lng);
      map.setBounds(
        [
          [Math.min(...lats), Math.min(...lngs)],
          [Math.max(...lats), Math.max(...lngs)],
        ],
        { checkZoomRange: true, zoomMargin: 40 },
      );
    }
    // Иначе (нет ни геолокации, ни города) НЕ отдаляем карту на всю страну —
    // оставляем стартовый центр, пока пользователь не определит местоположение.
  }, [uiPoints, data.pickupPointId, data.city, mapReady, selectPoint, userCoords, cityCenter]);

  const canNext = !!data.pickupPointId;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <MapPin className="h-5 w-5 text-brand-500" />
          Пункт выдачи
        </h2>

        <div className="mt-4 flex gap-2">
          {(
            [
              { id: "yandex" as const, label: "Яндекс Доставка" },
              { id: "cdek" as const, label: "СДЭК" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                onChange({
                  ...data,
                  deliveryProvider: p.id,
                  pickupPointId: null,
                  pickupPointName: null,
                  pickupPointAddress: null,
                  pickupPointLat: null,
                  pickupPointLng: null,
                })
              }
              className={cn(
                "flex-1 min-h-[48px] rounded-xl border py-2.5 text-sm font-medium transition-all",
                data.deliveryProvider === p.id
                  ? "border-brand-400 bg-brand-50 text-brand-700"
                  : "border-slate-200 text-muted hover:border-slate-300",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Геолокация: показываем контекст ДО запроса разрешения */}
        {geoStatus !== "granted" && (
          <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4">
            {geoStatus === "denied" || geoStatus === "unsupported" ? (
              <p className="text-sm text-ink">
                Не удалось определить местоположение — введите город вручную ниже.
              </p>
            ) : (
              <>
                <p className="text-sm text-ink">
                  Разрешите доступ к геолокации, чтобы мы подобрали ближайшие
                  пункты выдачи.
                </p>
                <button
                  type="button"
                  onClick={requestLocation}
                  disabled={geoStatus === "loading"}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
                >
                  {geoStatus === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LocateFixed className="h-4 w-4" />
                  )}
                  {geoStatus === "loading"
                    ? "Определяем…"
                    : "Определить автоматически"}
                </button>
              </>
            )}
          </div>
        )}

        {geoStatus === "granted" && (
          <p className="mt-4 flex items-center gap-1.5 text-sm text-emerald-700">
            <LocateFixed className="h-4 w-4" />
            Местоположение определено — показываем ближайшие пункты. Можно
            уточнить город вручную.
          </p>
        )}

        <input
          type="text"
          inputMode="text"
          autoComplete="address-level2"
          value={data.city}
          onChange={(e) =>
            onChange({
              ...data,
              city: e.target.value,
            })
          }
          placeholder="Ваш город (например, Москва)"
          className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-400"
        />

        {/* Переключатель Карта / Список — только на мобильном */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("map")}
            className={cn(
              "flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-medium transition-all",
              mobileTab === "map"
                ? "border-brand-400 bg-brand-50 text-brand-700"
                : "border-slate-200 text-muted",
            )}
          >
            <MapIcon className="h-4 w-4" /> Карта
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("list")}
            className={cn(
              "flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-medium transition-all",
              mobileTab === "list"
                ? "border-brand-400 bg-brand-50 text-brand-700"
                : "border-slate-200 text-muted",
            )}
          >
            <List className="h-4 w-4" /> Список
          </button>
        </div>

        <div className="pickup-layout mt-4">
          {/* Карта */}
          <div
            className={cn(
              "pickup-map-col",
              mobileTab === "list" && "pickup-hide-mobile",
            )}
          >
            {mapError ? (
              <div className="pickup-map-fallback">
                <MapPin className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-ink">
                  Карта временно недоступна
                </p>
                <p className="mt-1 text-xs text-muted">
                  Выберите пункт выдачи из списка — всё работает и без карты.
                </p>
              </div>
            ) : (
              <div className="pickup-map-wrap">
                <div ref={mapContainerRef} className="pickup-map" />
                {!mapReady && (
                  <div className="pickup-map-loading">
                    <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Список */}
          <div
            className={cn(
              "pickup-list-col",
              mobileTab === "map" && "pickup-hide-mobile",
            )}
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted">
                <Loader2 className="h-4 w-4 animate-spin" /> Загружаем пункты…
              </div>
            ) : uiPoints.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-muted">
                {data.city.trim()
                  ? "В этом городе пока нет пунктов выдачи. Попробуйте другой город или службу доставки."
                  : "Введите город, чтобы увидеть ближайшие пункты выдачи."}
              </div>
            ) : (
              <ul className="pickup-list space-y-2">
                {fetchError && (
                  <li className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    {fetchError}
                  </li>
                )}
                {uiPoints.map((p) => {
                  const isSelected = data.pickupPointId === p.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => selectPoint(p)}
                        className={cn(
                          "w-full rounded-xl border p-4 text-left transition-all",
                          isSelected
                            ? "border-brand-400 bg-brand-50"
                            : "border-slate-200 hover:border-slate-300",
                        )}
                      >
                        <p className="font-medium text-sm text-ink">
                          {p.address}
                        </p>
                        {p.hours && (
                          <p className="mt-1 text-xs text-muted">{p.hours}</p>
                        )}
                        <div className="mt-1 flex items-center justify-between gap-2">
                          {p.distanceKm != null && (
                            <p className="text-xs text-brand-600">
                              {p.distanceKm < 1
                                ? `${Math.round(p.distanceKm * 1000)} м ${
                                    distanceFromUser ? "от вас" : "от центра города"
                                  }`
                                : `${p.distanceKm.toFixed(1)} км ${
                                    distanceFromUser ? "от вас" : "от центра города"
                                  }`}
                            </p>
                          )}
                          {isSelected ? (
                            <span className="text-xs font-medium text-emerald-600">
                              ✓ Выбран
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-brand-600">
                              Выбрать этот пункт
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {data.pickupPointAddress && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <p className="text-xs font-medium text-emerald-800">
              Выбранный пункт ·{" "}
              {data.deliveryProvider === "yandex" ? "Яндекс Доставка" : "СДЭК"}
            </p>
            <p className="mt-1 text-sm text-ink">{data.pickupPointAddress}</p>
          </div>
        )}
      </section>

      <div className="order-step-actions">
        <div className="order-step-actions__inner">
          <button
            type="button"
            onClick={onBack}
            className="flex-1 rounded-xl border border-slate-200 py-3.5 text-base font-medium text-muted hover:bg-slate-50"
          >
            ← Назад
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!canNext}
            className={cn(
              "flex-[2] rounded-xl py-3.5 text-base font-semibold transition-colors",
              canNext
                ? "bg-brand-600 text-white hover:bg-brand-700"
                : "cursor-not-allowed bg-slate-200 text-slate-500",
            )}
          >
            {canNext ? "Далее — оплата" : "Сначала выберите пункт выдачи"}
          </button>
        </div>
      </div>
    </div>
  );
}
