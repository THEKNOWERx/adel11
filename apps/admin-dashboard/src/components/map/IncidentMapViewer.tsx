'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Card, CardHeader, CardContent } from '../ui/Card';
import { Badge, StatusBadge, EsiBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { IncidentRecord, ResponderRecord, FacilityRecord } from '../../services/syntheticData';

interface MapViewerProps {
  incidents: IncidentRecord[];
  responders: ResponderRecord[];
  facilities: FacilityRecord[];
}

export function IncidentMapViewer({ incidents, responders, facilities }: MapViewerProps) {
  const { t } = useLanguage();

  const [showIncidents, setShowIncidents] = useState(true);
  const [showResponders, setShowResponders] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>('ALL');
  const [selectedItem, setSelectedItem] = useState<{
    type: 'incident' | 'responder' | 'facility';
    data: IncidentRecord | ResponderRecord | FacilityRecord;
  } | null>(null);

  const filteredIncidents = incidents.filter(
    (i) => selectedGovernorate === 'ALL' || i.governorate === selectedGovernorate,
  );

  const filteredResponders = responders.filter((r) => r.isOnDuty && Boolean(r.currentLocation));

  const filteredFacilities = facilities.filter(
    (f) => selectedGovernorate === 'ALL' || f.governorate === selectedGovernorate,
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Map Graphic & Interactive Canvas */}
      <div className="lg:col-span-3 space-y-4">
        {/* Layer Filters HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">
              {t('طبقات الخريطة:', 'Map Layers:')}
            </span>
            <button
              onClick={() => setShowIncidents(!showIncidents)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                showIncidents
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500 opacity-60'
              }`}
            >
              🚨 {t('البلاغات النشطة', 'Incidents')} ({filteredIncidents.length})
            </button>
            <button
              onClick={() => setShowResponders(!showResponders)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                showResponders
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500 opacity-60'
              }`}
            >
              🚑 {t('المستجيبون المتصلون', 'Responders')} ({filteredResponders.length})
            </button>
            <button
              onClick={() => setShowFacilities(!showFacilities)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                showFacilities
                  ? 'bg-sky-50 border-sky-300 text-sky-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500 opacity-60'
              }`}
            >
              🏥 {t('المستشفيات المعتمدة', 'Facilities')} ({filteredFacilities.length})
            </button>
          </div>

          {/* Governorate Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">{t('المحافظة:', 'Gov:')}</span>
            <select
              value={selectedGovernorate}
              onChange={(e) => setSelectedGovernorate(e.target.value)}
              className="text-xs font-medium border border-slate-200 rounded-lg p-1.5 bg-slate-50 text-slate-700 focus:outline-none"
            >
              <option value="ALL">{t('كافة محافظات المملكة', 'All Governorates')}</option>
              <option value="Amman">عمان (Amman)</option>
              <option value="Zarqa">الزرقاء (Zarqa)</option>
              <option value="Irbid">إربد (Irbid)</option>
              <option value="Aqaba">العقبة (Aqaba)</option>
            </select>
          </div>
        </div>

        {/* GIS Canvas Container */}
        <div className="relative w-full h-[540px] rounded-2xl bg-[#08182B] border border-slate-800 overflow-hidden shadow-inner flex flex-col justify-between p-6">
          {/* Top HUD Banner */}
          <div className="flex justify-between items-start z-10">
            <div className="bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700 text-xs">
              <div className="text-sky-400 font-bold">
                {t(
                  'نظام الملاحة الجغرافية الموحد (WGS84 EPSG:4326)',
                  'Unified GIS Coordinate Grid',
                )}
              </div>
              <div className="text-slate-400 text-[11px] mt-0.5">
                {t(
                  'المركز: المملكة الأردنية الهاشمية (31.95°N, 35.91°E)',
                  'Jordan National Center',
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{t('تحديث فوري نشط (Real-time)', 'Real-time Feed Active')}</span>
            </div>
          </div>

          {/* Simulated Geographical Markers Display */}
          <div className="my-auto grid grid-cols-2 sm:grid-cols-3 gap-4 z-10 max-w-4xl mx-auto w-full">
            {/* Incidents Pins */}
            {showIncidents &&
              filteredIncidents.map((inc) => (
                <div
                  key={inc.id}
                  onClick={() => setSelectedItem({ type: 'incident', data: inc })}
                  className="bg-slate-900/85 hover:bg-slate-800 cursor-pointer p-3 rounded-xl border border-rose-500/40 hover:border-rose-400 transition-all shadow-lg"
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-rose-400 font-bold text-xs truncate">
                      🚨 {inc.incidentNumber}
                    </span>
                    <EsiBadge level={inc.severityLevel} />
                  </div>
                  <p className="text-slate-200 text-xs font-medium line-clamp-1">
                    {inc.description}
                  </p>
                  <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                    <span>{inc.governorate}</span>
                    <span>
                      {inc.latitude.toFixed(3)}°N, {inc.longitude.toFixed(3)}°E
                    </span>
                  </div>
                </div>
              ))}

            {/* Responders Pins */}
            {showResponders &&
              filteredResponders.map((resp) => {
                const isLive = resp.currentLocation?.freshnessStatus === 'LIVE';
                return (
                  <div
                    key={resp.id}
                    onClick={() => setSelectedItem({ type: 'responder', data: resp })}
                    className={`bg-slate-900/85 hover:bg-slate-800 cursor-pointer p-3 rounded-xl border transition-all shadow-lg ${
                      isLive
                        ? 'border-emerald-500/50 hover:border-emerald-400'
                        : 'border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-emerald-400 font-bold text-xs">🚑 {resp.fullName}</span>
                      <Badge variant={isLive ? 'live' : 'stale'}>
                        {isLive ? t('مباشر', 'LIVE') : t('إشارة قديمة', 'STALE')}
                      </Badge>
                    </div>
                    <p className="text-slate-300 text-xs">{resp.organizationName}</p>
                    <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                      <span>دقة: ±{resp.currentLocation?.accuracyMeters}م</span>
                      <span>{resp.currentLocation?.latitude.toFixed(3)}°N</span>
                    </div>
                  </div>
                );
              })}

            {/* Facilities Pins */}
            {showFacilities &&
              filteredFacilities.slice(0, 3).map((fac) => (
                <div
                  key={fac.id}
                  onClick={() => setSelectedItem({ type: 'facility', data: fac })}
                  className="bg-slate-900/85 hover:bg-slate-800 cursor-pointer p-3 rounded-xl border border-sky-500/40 hover:border-sky-400 transition-all shadow-lg"
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-sky-400 font-bold text-xs truncate">🏥 {fac.nameAr}</span>
                    <Badge variant="info">24/7 طوارئ</Badge>
                  </div>
                  <p className="text-slate-300 text-xs">{fac.addressAr}</p>
                  <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                    <span>إشغال الطوارئ: {fac.occupancyRate}%</span>
                    <span>{fac.phone}</span>
                  </div>
                </div>
              ))}
          </div>

          {/* Bottom Coordinate Bar & Legal Guardrail */}
          <div className="flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-400 bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-800 gap-2 z-10">
            <span>
              🔒{' '}
              {t(
                'نظام مراقبة جغرافي محمي بموجب قانون حماية البيانات الأردني (حذف تلقائي بعد 24 ساعة)',
                'Telemetry auto-purged after 24 hours under Jordan PDPL',
              )}
            </span>
            <span>
              {t('نطاق التغطية: المملكة الأردنية الهاشمية', 'Jordan National Boundary Protected')}
            </span>
          </div>
        </div>
      </div>

      {/* Selected Entity Inspector Pane */}
      <div className="lg:col-span-1">
        <Card className="h-full flex flex-col">
          <CardHeader
            title={t('تفاصيل الموقع المحدد', 'Location Inspector')}
            subtitle={
              selectedItem
                ? t('بيانات المعلم الجغرافي', 'Selected point telemetries')
                : t('انقر على معلم لمعاينة تفاصيله', 'Click marker on map')
            }
          />
          <CardContent className="flex-1 flex flex-col justify-between">
            {selectedItem ? (
              <div className="space-y-4 text-xs">
                {selectedItem.type === 'incident' && (
                  <>
                    <div>
                      <span className="text-slate-400">{t('رقم البلاغ:', 'Incident ID:')}</span>
                      <p className="text-sm font-bold text-slate-900">
                        {(selectedItem.data as IncidentRecord).incidentNumber}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        {t('الحالة والأولوية:', 'Status & Triage:')}
                      </span>
                      <div className="flex gap-2 mt-1">
                        <StatusBadge status={(selectedItem.data as IncidentRecord).status} />
                        <EsiBadge level={(selectedItem.data as IncidentRecord).severityLevel} />
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">{t('الوصف الميداني:', 'Description:')}</span>
                      <p className="text-slate-800 mt-0.5 leading-relaxed">
                        {(selectedItem.data as IncidentRecord).description}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        {t('الإحداثيات الجغرافية:', 'GPS Coordinates:')}
                      </span>
                      <p className="font-mono text-slate-700 mt-0.5">
                        {(selectedItem.data as IncidentRecord).latitude.toFixed(5)}°N,{' '}
                        {(selectedItem.data as IncidentRecord).longitude.toFixed(5)}°E
                      </p>
                    </div>
                  </>
                )}

                {selectedItem.type === 'responder' && (
                  <>
                    <div>
                      <span className="text-slate-400">{t('اسم المسعف:', 'Responder Name:')}</span>
                      <p className="text-sm font-bold text-slate-900">
                        {(selectedItem.data as ResponderRecord).fullName}
                      </p>
                      <p className="text-slate-500">
                        {(selectedItem.data as ResponderRecord).profession}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        {t('حالة الاتصال والجاهزية:', 'Connection Freshness:')}
                      </span>
                      <div className="mt-1">
                        <Badge
                          variant={
                            (selectedItem.data as ResponderRecord).currentLocation
                              ?.freshnessStatus === 'LIVE'
                              ? 'live'
                              : 'stale'
                          }
                        >
                          {(selectedItem.data as ResponderRecord).currentLocation
                            ?.freshnessStatus === 'LIVE'
                            ? t('متصل ومباشر (LIVE)', 'Live Connection')
                            : t('إشارة قديمة (STALE)', 'Stale Coordinates')}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        {t('الجهة التابع لها:', 'Organization:')}
                      </span>
                      <p className="text-slate-800 font-medium">
                        {(selectedItem.data as ResponderRecord).organizationName}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        {t('رقم ترخيص النقابة:', 'Syndicate ID:')}
                      </span>
                      <p className="text-slate-800 font-mono">
                        {(selectedItem.data as ResponderRecord).licenseNumber}
                      </p>
                    </div>
                  </>
                )}

                {selectedItem.type === 'facility' && (
                  <>
                    <div>
                      <span className="text-slate-400">
                        {t('اسم المستشفى / المركز:', 'Facility Name:')}
                      </span>
                      <p className="text-sm font-bold text-slate-900">
                        {(selectedItem.data as FacilityRecord).nameAr}
                      </p>
                      <p className="text-slate-500">
                        {(selectedItem.data as FacilityRecord).nameEn}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">{t('العنوان:', 'Address:')}</span>
                      <p className="text-slate-800">
                        {(selectedItem.data as FacilityRecord).addressAr}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        {t('هاتف الطوارئ:', 'Emergency Line:')}
                      </span>
                      <p className="font-bold text-[#006699]">
                        {(selectedItem.data as FacilityRecord).phone}
                      </p>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs">
                {t(
                  'انقر على أي بلاغ أو مستجيب ميداني في الخريطة لعرض إحداثياته الدقيقة وبياناته العملياتية.',
                  'Select any active marker on the map to inspect live telemetries and details.',
                )}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setSelectedItem(null)}
                disabled={!selectedItem}
              >
                {t('إلغاء التحديد', 'Clear Selection')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
