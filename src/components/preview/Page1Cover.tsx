import React from 'react';
import { BulletinData, LiturgicalClass } from '../../types/bulletin';
import {
  buildUpdatedDateFormatted,
  formatCalendarWeekRange,
  formatFeastTitle,
  formatWeekdayShort,
  normalizeEditedWeekday,
  parseCalendarDateParts,
} from '../../utils/calendarDisplay';
import { FONT_GARAMOND, EditableText } from './previewShared';

interface Page1CoverProps {
  bulletin: BulletinData;
  updateBulletin: (updater: (prev: BulletinData) => BulletinData) => void;
  previewMode: 'pages' | 'booklet';
}

export const Page1Cover: React.FC<Page1CoverProps> = ({
  bulletin,
  updateBulletin,
  previewMode,
}) => {
  const { sunday, weekDays, nextSunday, massSettings, generalInfo } = bulletin;
  // Clean Kyriale title for Missal box symmetry (e.g. "Mass VI (Rex Genitor)" -> "Mass VI")
  const shortKyrialeName = massSettings.kyrialeName.split('(')[0].trim();

  const weekRangeLabel =
    weekDays.length > 0
      ? formatCalendarWeekRange(weekDays[0], nextSunday)
      : formatCalendarWeekRange(nextSunday, nextSunday);

  return (
    <div
      data-page="1"
      className="page-sheet page-break-after-pdf w-[148mm] h-[210mm] min-h-[210mm] max-h-[210mm] bg-white text-black shadow-xl print:shadow-none flex flex-col justify-between overflow-hidden relative ring-1 ring-stone-400 print:ring-0 box-border"
      style={{
        fontFamily: FONT_GARAMOND,
        fontFeatureSettings: '"liga" 1, "kern" 1, "dlig" 1',
        order: previewMode === 'booklet' ? 2 : 1,
      }}
    >
      <div className="flex-1 flex flex-col justify-between h-full w-full overflow-hidden">
        {/* Header Banner (118px height) with full-bleed bleed margins to eliminate right-edge gap */}
        <div className="relative w-[calc(100%+4px)] -mr-1 -ml-0.5 h-[118px] bg-black overflow-hidden flex items-center justify-between px-5 select-none border-b-2 border-stone-900 shrink-0">
          {/* Background 4K Altar Consecration Image */}
          <img
            src={`${import.meta.env.BASE_URL}assets/banner-4k.png`}
            crossOrigin="anonymous"
            alt="Elevation of the Sacred Host at High Altar"
            className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] object-cover opacity-90 object-[center_36%] filter contrast-105 brightness-115 pointer-events-none"
          />
          {/* Refined Gradient Overlay */}
          <div className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] bg-gradient-to-r from-black/60 via-black/20 to-black/75 pointer-events-none" />

          {/* High-Resolution Coat of Arms on Left */}
          <div className="relative z-10 flex items-center">
            <div className="w-[74px] h-[74px] rounded-full bg-white/95 p-1 shadow-md border-2 border-stone-900 flex items-center justify-center">
              <img
                src={`${import.meta.env.BASE_URL}assets/crest-highres.png`}
                crossOrigin="anonymous"
                alt="Singapore Latin Mass Community Coat of Arms"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Title on Right (Directly editable on preview) */}
          <div className="relative z-10 text-right">
            <h1
              contentEditable
              suppressContentEditableWarning
              className="text-white font-bold text-[18px] tracking-[0.14em] leading-[1.16] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] uppercase cursor-text outline-none focus:ring-1 focus:ring-amber-400 rounded-xs"
              style={{ fontFamily: FONT_GARAMOND }}
            >
              Singapore<br />
              Extraordinary<br />
              Form<br />
              Community
            </h1>
          </div>
        </div>

        {/* Page 1 Body Content - Fills A5 height cleanly without trailing empty space */}
        <div className="px-5 pt-3 pb-3.5 flex-1 min-h-0 flex flex-col gap-2.5">
          {/* 1. General Information Box */}
          <div className="shrink-0 border border-stone-900 rounded-xs overflow-hidden text-black bg-white shadow-xs">
            <div className="bg-[#e5e5e5] text-center py-0.5 border-b border-stone-900">
              <h2
                contentEditable
                suppressContentEditableWarning
                className="font-bold text-[14.5px] tracking-widest uppercase text-black cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                style={{ fontFamily: FONT_GARAMOND }}
              >
                General Information
              </h2>
            </div>
            <div className="grid grid-cols-2 divide-x divide-stone-300 px-3 py-1.5 text-[13.5px] leading-tight">
              {/* Left Column: Venue & Rosary */}
              <div className="space-y-1.5 pr-2.5">
                <div className="flex items-start justify-between">
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    className="font-bold text-stone-900 uppercase tracking-wider text-[12px] cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  >
                    Venue:
                  </span>
                  <div className="text-right">
                    <EditableText
                      as="span"
                      value={generalInfo.venueName}
                      onCommit={(val) =>
                        updateBulletin((prev) => ({
                          ...prev,
                          generalInfo: { ...prev.generalInfo, venueName: val.trim() },
                        }))
                      }
                      className="font-bold text-black text-[15px] block leading-tight cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                    />
                    <EditableText
                      as="span"
                      value={generalInfo.venueStreet}
                      onCommit={(val) =>
                        updateBulletin((prev) => ({
                          ...prev,
                          generalInfo: { ...prev.generalInfo, venueStreet: val.trim() },
                        }))
                      }
                      className="italic text-[12.5px] text-stone-700 block leading-tight cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-stone-200">
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    className="font-bold text-stone-900 uppercase tracking-wider text-[12px] cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  >
                    Rosary:
                  </span>
                  <EditableText
                    as="span"
                    value={generalInfo.rosaryTiming}
                    onCommit={(val) =>
                      updateBulletin((prev) => ({
                        ...prev,
                        generalInfo: { ...prev.generalInfo, rosaryTiming: val.trim() },
                      }))
                    }
                    className="font-bold text-black text-[15px] cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  />
                </div>
              </div>

              {/* Right Column: Mass Timing & Confessions */}
              <div className="space-y-1.5 pl-2.5">
                <div className="flex items-start justify-between">
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    className="font-bold text-stone-900 uppercase tracking-wider text-[12px] cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  >
                    Mass Timing:
                  </span>
                  <div className="text-right">
                    <EditableText
                      as="span"
                      value={generalInfo.massTiming}
                      onCommit={(val) =>
                        updateBulletin((prev) => ({
                          ...prev,
                          generalInfo: { ...prev.generalInfo, massTiming: val.trim() },
                        }))
                      }
                      className="font-bold text-black text-[15px] block leading-tight cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                    />
                    <span
                      contentEditable
                      suppressContentEditableWarning
                      className="text-[11px] text-stone-600 block uppercase tracking-wider leading-tight cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                    >
                      Extraordinary Form
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-stone-200">
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    className="font-bold text-stone-900 uppercase tracking-wider text-[12px] cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  >
                    Confessions:
                  </span>
                  <EditableText
                    as="span"
                    value={generalInfo.confessionsTiming}
                    onCommit={(val) =>
                      updateBulletin((prev) => ({
                        ...prev,
                        generalInfo: { ...prev.generalInfo, confessionsTiming: val.trim() },
                      }))
                    }
                    className="font-bold text-black text-[15px] cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Selected Sunday Box & Edmund Campion Missal Pages Card (Balanced 50/50 Grid) */}
          <div className="shrink-0 bg-[#f4f4f4] border border-stone-900 p-2 rounded-xs shadow-xs">
            <div className="grid grid-cols-2 gap-2.5 items-stretch">
              {/* Left Side: Sunday Title & Commemorations */}
              <div className="flex flex-col justify-center">
                <EditableText
                  as="p"
                  value={sunday.dateFormatted}
                  onCommit={(val) =>
                    updateBulletin((prev) => ({
                      ...prev,
                      sunday: { ...prev.sunday, dateFormatted: val.trim() },
                    }))
                  }
                  className="font-bold text-[16px] text-black leading-tight cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                />
                <EditableText
                  as="p"
                  value={`${formatFeastTitle(sunday.title)}, ${sunday.liturgicalClass}`}
                  onCommit={(val) => {
                    const trimmed = val.trim();
                    const match = trimmed.match(/^(.*),\s*(I|II|III|IV)$/i);
                    updateBulletin((prev) => ({
                      ...prev,
                      sunday: match
                        ? {
                            ...prev.sunday,
                            title: match[1].trim(),
                            liturgicalClass: match[2].toUpperCase() as LiturgicalClass,
                          }
                        : { ...prev.sunday, title: trimmed },
                    }));
                  }}
                  className="font-bold text-[16px] text-black leading-tight mt-0.5 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                />
                {sunday.commemoration && (
                  <p className="text-[13px] text-stone-800 mt-1 leading-snug">
                    <span className="font-bold text-black">Commemoration:</span>{' '}
                    <EditableText
                      as="span"
                      value={formatFeastTitle(sunday.commemoration)}
                      onCommit={(val) =>
                        updateBulletin((prev) => ({
                          ...prev,
                          sunday: { ...prev.sunday, commemoration: val.trim() },
                        }))
                      }
                      className="cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                    />
                  </p>
                )}
              </div>

              {/* Right Side: Symmetrical Edmund Campion Missal Pages Card */}
              <div className="bg-white border border-stone-900 rounded-xs p-2 text-black shadow-xs flex flex-col justify-between">
                <p
                  contentEditable
                  suppressContentEditableWarning
                  className="text-center text-[12.5px] font-bold text-black uppercase tracking-wider border-b border-stone-300 pb-0.5 mb-1 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                  style={{ fontFamily: FONT_GARAMOND }}
                >
                  Campion Missal Pages
                </p>
                <div className="grid grid-cols-2 divide-x divide-stone-300 text-[12.5px] leading-tight">
                  {/* Sub-column 1 */}
                  <div className="pr-1.5 space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="text-stone-700">Order:</span>
                      <EditableText
                        as="span"
                        value={`p. ${massSettings.orderOfMassPage}`}
                        onCommit={(val) => {
                          const m = val.match(/(\d+)/);
                          if (!m) return;
                          const page = parseInt(m[1], 10);
                          updateBulletin((prev) => ({
                            ...prev,
                            massSettings: { ...prev.massSettings, orderOfMassPage: page },
                          }));
                        }}
                        className="font-bold text-black text-[14px] ml-1 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-stone-700">Propers:</span>
                      <EditableText
                        as="span"
                        value={`p. ${massSettings.propersPage}`}
                        onCommit={(val) => {
                          const m = val.match(/(\d+)/);
                          if (!m) return;
                          const page = parseInt(m[1], 10);
                          updateBulletin((prev) => ({
                            ...prev,
                            sunday: { ...prev.sunday, propersPage: page },
                            massSettings: { ...prev.massSettings, propersPage: page },
                          }));
                        }}
                        className="font-bold text-black text-[14px] ml-1 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                    </div>
                  </div>

                  {/* Sub-column 2: Displays Mass XVII and Mass XVIII cleanly */}
                  <div className="pl-1.5 space-y-1">
                    <div className="flex justify-between items-baseline">
                      <EditableText
                        as="span"
                        value={`${shortKyrialeName}:`}
                        onCommit={(val) => {
                          const cleaned = val.trim().replace(/:$/, '').trim();
                          if (!cleaned) return;
                          updateBulletin((prev) => ({
                            ...prev,
                            massSettings: { ...prev.massSettings, kyrialeName: cleaned },
                          }));
                        }}
                        className="text-stone-700 whitespace-nowrap cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                      <EditableText
                        as="span"
                        value={`p. ${massSettings.kyrialePage}`}
                        onCommit={(val) => {
                          const m = val.match(/(\d+)/);
                          if (!m) return;
                          const page = parseInt(m[1], 10);
                          updateBulletin((prev) => ({
                            ...prev,
                            massSettings: { ...prev.massSettings, kyrialePage: page },
                          }));
                        }}
                        className="font-bold text-black text-[14px] whitespace-nowrap ml-1 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                    </div>
                    <div className="flex justify-between items-baseline">
                      <EditableText
                        as="span"
                        value={`${massSettings.credoName}:`}
                        onCommit={(val) => {
                          const cleaned = val.trim().replace(/:$/, '').trim();
                          if (!cleaned) return;
                          updateBulletin((prev) => ({
                            ...prev,
                            massSettings: { ...prev.massSettings, credoName: cleaned },
                          }));
                        }}
                        className="text-stone-700 whitespace-nowrap cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                      <EditableText
                        as="span"
                        value={`p. ${massSettings.credoPage}`}
                        onCommit={(val) => {
                          const m = val.match(/(\d+)/);
                          if (!m) return;
                          const page = parseInt(m[1], 10);
                          updateBulletin((prev) => ({
                            ...prev,
                            massSettings: { ...prev.massSettings, credoPage: page },
                          }));
                        }}
                        className="font-bold text-black text-[14px] whitespace-nowrap ml-1 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Calendar of the Week Section (Heading + Table stretches cleanly to page bottom) */}
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Calendar of the Week Heading */}
            <div className="shrink-0 mb-1.5 flex items-baseline justify-between gap-2 border-b-2 border-stone-900 pb-0.5">
              <EditableText
                as="h2"
                value="Calendar of the Week"
                className="font-bold text-[15px] text-black tracking-wide uppercase whitespace-nowrap cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                style={{ fontFamily: FONT_GARAMOND }}
              />
              <EditableText
                as="span"
                value={weekRangeLabel}
                className="text-[12px] font-bold text-stone-700 uppercase tracking-wider whitespace-nowrap shrink-0 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
              />
            </div>

            {/* Weekdays Table (Monday through Saturday + Next Sunday) */}
            <div className="flex-1 min-h-0 flex flex-col border border-stone-900 rounded-xs divide-y divide-stone-300 overflow-hidden bg-white shadow-xs">
              {weekDays.map((day, idx) => {
                const rawTitle =
                  day.isFeria || day.title.toLowerCase().startsWith('feria') ? 'Feria' : day.title;
                const displayTitle = formatFeastTitle(rawTitle);
                const displayCommemoration = day.commemoration
                  ? formatFeastTitle(day.commemoration)
                  : undefined;
                const dateParts = parseCalendarDateParts(day);
                const weekdayShort = formatWeekdayShort(day.dayOfWeek, day.dateStr);
                const dayLabel = dateParts.customDayLabel ?? String(dateParts.day);
                const isHighlighted = Boolean(day.isSunday || day.isSingaporeFeast);

                return (
                  <div
                    key={day.id}
                    className="grow py-1 px-3.5 flex items-stretch gap-3 hover:bg-stone-50"
                  >
                    {/* Thin Fixed-width Left Column: Weekday centered above large Day Number */}
                    <div className="w-[48px] shrink-0 flex flex-col items-center justify-center text-center leading-none pr-2.5 border-r border-stone-300">
                      <EditableText
                        as="span"
                        value={weekdayShort}
                        onCommit={(val) => {
                          const normalized = normalizeEditedWeekday(val);
                          if (!normalized) return;
                          updateBulletin((prev) => {
                            const nextDays = [...prev.weekDays];
                            nextDays[idx] = { ...nextDays[idx], dayOfWeek: normalized };
                            return { ...prev, weekDays: nextDays };
                          });
                        }}
                        className="text-[10.5px] font-bold tracking-[0.14em] uppercase text-stone-700 leading-none cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                      <EditableText
                        as="span"
                        value={dayLabel}
                        onCommit={(val) =>
                          updateBulletin((prev) => {
                            const nextDays = [...prev.weekDays];
                            nextDays[idx] = {
                              ...nextDays[idx],
                              dateFormatted: buildUpdatedDateFormatted(nextDays[idx], {
                                dayInput: val,
                              }),
                            };
                            return { ...prev, weekDays: nextDays };
                          })
                        }
                        className="text-[24px] font-bold text-black leading-none tracking-tight mt-0.5 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                    </div>

                    {/* Feast Title & Commemoration */}
                    <div className="flex-1 min-w-0 pr-4 flex flex-col justify-center py-0.5">
                      <EditableText
                        as="p"
                        value={displayTitle}
                        onCommit={(val) =>
                          updateBulletin((prev) => {
                            const trimmed = val.trim();
                            const nextDays = [...prev.weekDays];
                            nextDays[idx] = {
                              ...nextDays[idx],
                              title: trimmed,
                              isFeria: trimmed.toLowerCase() === 'feria',
                            };
                            return { ...prev, weekDays: nextDays };
                          })
                        }
                        className={`text-[15.5px] leading-snug cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs ${
                          isHighlighted ? 'font-bold text-black' : 'font-medium text-stone-950'
                        }`}
                      />
                      {displayCommemoration && (
                        <p className="text-[12.5px] text-stone-800 mt-0.5 italic leading-snug">
                          Commemoration:{' '}
                          <EditableText
                            as="span"
                            value={displayCommemoration}
                            onCommit={(val) =>
                              updateBulletin((prev) => {
                                const nextDays = [...prev.weekDays];
                                nextDays[idx] = { ...nextDays[idx], commemoration: val.trim() };
                                return { ...prev, weekDays: nextDays };
                              })
                            }
                            className="cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                          />
                        </p>
                      )}
                    </div>

                    {/* Consistent Classical Serif Roman Numeral */}
                    <div className="flex items-center shrink-0">
                      <EditableText
                        as="div"
                        value={day.liturgicalClass}
                        onCommit={(val) => {
                          const upper = val.trim().toUpperCase();
                          if (upper === 'I' || upper === 'II' || upper === 'III' || upper === 'IV') {
                            updateBulletin((prev) => {
                              const nextDays = [...prev.weekDays];
                              nextDays[idx] = {
                                ...nextDays[idx],
                                liturgicalClass: upper as LiturgicalClass,
                              };
                              return { ...prev, weekDays: nextDays };
                            });
                          }
                        }}
                        className="text-black font-bold text-[21px] select-none min-w-7 text-right tracking-tight font-serif cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                        style={{ fontFamily: FONT_GARAMOND }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Next Sunday Row */}
              {(() => {
                const nextSunParts = parseCalendarDateParts(nextSunday);
                const nextSunWeekday = formatWeekdayShort(nextSunday.dayOfWeek, nextSunday.dateStr);
                const nextSunDayLabel = nextSunParts.customDayLabel ?? String(nextSunParts.day);
                const isNextSunHighlighted = Boolean(
                  nextSunday.isSunday || nextSunday.isSingaporeFeast
                );
                const nextSunTitle = formatFeastTitle(nextSunday.title);
                const nextSunCommemoration = nextSunday.commemoration
                  ? formatFeastTitle(nextSunday.commemoration)
                  : undefined;

                return (
                  <div className="grow py-1 px-3.5 flex items-stretch gap-3 bg-stone-100 border-t-2 border-stone-900">
                    {/* Thin Fixed-width Left Column matching weekday rows */}
                    <div className="w-[48px] shrink-0 flex flex-col items-center justify-center text-center leading-none pr-2.5 border-r border-stone-300">
                      <EditableText
                        as="span"
                        value={nextSunWeekday}
                        onCommit={(val) => {
                          const normalized = normalizeEditedWeekday(val);
                          if (!normalized) return;
                          updateBulletin((prev) => ({
                            ...prev,
                            nextSunday: { ...prev.nextSunday, dayOfWeek: normalized },
                          }));
                        }}
                        className="text-[10.5px] font-bold tracking-[0.14em] uppercase text-stone-700 leading-none cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                      <EditableText
                        as="span"
                        value={nextSunDayLabel}
                        onCommit={(val) =>
                          updateBulletin((prev) => ({
                            ...prev,
                            nextSunday: {
                              ...prev.nextSunday,
                              dateFormatted: buildUpdatedDateFormatted(prev.nextSunday, {
                                dayInput: val,
                              }),
                            },
                          }))
                        }
                        className="text-[24px] font-bold text-black leading-none tracking-tight mt-0.5 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      />
                    </div>

                    {/* Next Sunday Rubric Label, Title & Optional Commemoration */}
                    <div className="flex-1 min-w-0 pr-4 flex flex-col justify-center py-0.5">
                      <span
                        contentEditable
                        suppressContentEditableWarning
                        className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#991b1b] leading-none mb-0.5 cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                      >
                        Next Sunday
                      </span>
                      <EditableText
                        as="p"
                        value={nextSunTitle}
                        onCommit={(val) =>
                          updateBulletin((prev) => ({
                            ...prev,
                            nextSunday: { ...prev.nextSunday, title: val.trim() },
                          }))
                        }
                        className={`text-[15.5px] leading-snug cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs ${
                          isNextSunHighlighted
                            ? 'font-bold text-black'
                            : 'font-medium text-stone-950'
                        }`}
                      />
                      {nextSunCommemoration && (
                        <p className="text-[12.5px] text-stone-800 mt-0.5 italic leading-snug">
                          Commemoration:{' '}
                          <EditableText
                            as="span"
                            value={nextSunCommemoration}
                            onCommit={(val) =>
                              updateBulletin((prev) => ({
                                ...prev,
                                nextSunday: { ...prev.nextSunday, commemoration: val.trim() },
                              }))
                            }
                            className="cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                          />
                        </p>
                      )}
                    </div>

                    <div className="flex items-center shrink-0">
                      <EditableText
                        as="div"
                        value={nextSunday.liturgicalClass}
                        onCommit={(val) => {
                          const upper = val.trim().toUpperCase();
                          if (upper === 'I' || upper === 'II' || upper === 'III' || upper === 'IV') {
                            updateBulletin((prev) => ({
                              ...prev,
                              nextSunday: {
                                ...prev.nextSunday,
                                liturgicalClass: upper as LiturgicalClass,
                              },
                            }));
                          }
                        }}
                        className="text-black font-bold text-[21px] select-none min-w-7 text-right tracking-tight font-serif cursor-text outline-none focus:ring-1 focus:ring-amber-800 rounded-xs"
                        style={{ fontFamily: FONT_GARAMOND }}
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
