import { useMemo } from 'react';
import { DriverInfoRow } from './components/DriverInfoRow/DriverInfoRow';
import {
  useDrivingState,
  useWeekendInfoNumCarClasses,
  useWeekendInfoTeamRacing,
  useSessionVisibility,
  useGeneralSettings,
  useLapTimesStoreUpdater,
  useLapTimeHistory,
  useCarIdxRollingAvgLapTime,
  useFocusCarIdx,
  useTrackStateSelector,
  trackStateSelectors,
  useP2PDisplayStates,
  usePitStopDuration,
  usePitLaneStore,
  useActiveSimulator,
} from '@irdashies/context';
import {
  hiddenRatingColumns,
  simulatorHasDriverRatings,
} from '@irdashies/types';
import {
  useRelativeSettings,
  useDriverRelatives,
  useHighlightColor,
  useDriverTagMap,
} from './hooks';
import { SessionBar } from './components/SessionBar/SessionBar';
import { TitleBar } from './components/TitleBar/TitleBar';
import { useIsSingleMake } from './hooks/useIsSingleMake';
import { useTrackLimitsMax } from './hooks/useTrackLimitsMax';
import { calculateLapDeltas } from './hooks';
import { FlagContour } from '@irdashies/utils/FlagContour';
import { getFlag } from '@irdashies/utils/getFlag';
import { getFlagContourStyle } from '@irdashies/utils/getFlagContourStyle';
import {
  applyReactiveColumns,
  DEFAULT_RELATIVE_REACTIVE,
  reactiveColumnsKey,
} from './reactiveColumns';

/** The relative widget: the cars just ahead of and behind the focus car. */
export const Relative = () => {
  const settings = useRelativeSettings();
  const generalSettings = useGeneralSettings();
  // Resolved here and passed down, so the rows stay driven by props rather
  // than reaching into context themselves.
  const simulator = useActiveSimulator();
  // Resolved once per widget and passed down, so the rows stay driven by
  // props. Decides whether a driver with no rating gets the iRacing badge's
  // "AI" placeholder -- which is right for iRacing and wrong for LMU, where
  // nobody has a licence or an iRating and a human's rank arrives late.
  const hasDriverRatings = simulatorHasDriverRatings(simulator);
  const hiddenColumns = useMemo<ReadonlySet<string>>(
    () =>
      // Per column: both sims fill `badge` -- an iRacing licence or an LMU
      // rank pair -- while iratingChange is iRacing's alone and lmuBadge is
      // LMU's. One flag per simulator could not say that, and hid LMU's ranks.
      hiddenRatingColumns(simulator),
    [simulator]
  );
  const buffer = settings?.buffer ?? 3;
  const { isDriving } = useDrivingState();
  const standings = useDriverRelatives({
    buffer,
    hideDriversInPitStall: settings?.hideDriversInPitStall ?? false,
  });
  // LMU reports no iRacing flair id, so a grid of LMU drivers is all zeroes
  // here and the column would stay hidden however many flags are available.
  // Its country arrives on lmuRating instead.
  const hasAnyCountryFlag = useMemo(
    () =>
      standings.some(
        (result) =>
          (result.driver?.flairId ?? 0) > 0 ||
          !!result.driver?.lmuRating?.countryCode
      ),
    [standings]
  );
  const highlightColor = useHighlightColor();
  const { tagMap, hasAnyTag } = useDriverTagMap(settings?.driverTag?.enabled);
  const numCarClasses = useWeekendInfoNumCarClasses();
  const isMultiClass = (numCarClasses ?? 0) > 1;
  const isSessionVisible = useSessionVisibility(settings?.sessionVisibility);

  const sessionFlags =
    useTrackStateSelector(trackStateSelectors.sessionFlags) ?? 0;
  const flagContourSetting = settings?.stylingOptions?.flagContour;
  const flagContourStyle = flagContourSetting?.enabled
    ? getFlagContourStyle(getFlag(sessionFlags).label)
    : undefined;
  const borderWidth = flagContourSetting?.borderWidth ?? 5;

  const p2pDisplayStates = useP2PDisplayStates();

  const lapTimeDeltasEnabled = settings?.lapTimeDeltas?.enabled ?? false;
  useLapTimesStoreUpdater(
    lapTimeDeltasEnabled || !!settings?.avgLapTime?.enabled
  );
  const avgLapTimes = useCarIdxRollingAvgLapTime(
    settings?.avgLapTime?.numLaps ?? 5,
    settings?.avgLapTime?.excludePitLaps ?? false
  );
  const numLapDeltas = settings?.lapTimeDeltas?.numLaps ?? 3;
  const focusCarIdx = useFocusCarIdx();
  const lapTimeHistory = useLapTimeHistory();
  const lapDeltasByCarIdx = useMemo(
    () => calculateLapDeltas(lapTimeHistory, focusCarIdx, lapTimeDeltasEnabled),
    [lapTimeHistory, focusCarIdx, lapTimeDeltasEnabled]
  );

  // Fork: reactive columns stay hidden until some driver has data for them.
  const liveSettings = applyReactiveColumns(
    settings,
    standings.map((r) => ({
      ...r,
      lapTimeDeltas: lapDeltasByCarIdx?.[r.carIdx]?.slice(-numLapDeltas),
    })),
    DEFAULT_RELATIVE_REACTIVE
  );
  const liveKey = reactiveColumnsKey(liveSettings);
  // Rebuilt only when a column appears or hides, not on every tick.
  const columnSettings = useMemo(
    () => liveSettings,
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    [settings, liveKey]
  );
  const showLapDeltas = columnSettings?.lapTimeDeltas?.enabled ?? false;
  const shownLapDeltas = columnSettings?.lapTimeDeltas?.numLaps ?? numLapDeltas;
  // Fork: reactive badges add width beside the name; otherwise the name and
  // its badges share one fixed-width cell, as in irdashies.
  const nameFit =
    (columnSettings?.driverName?.reactiveStatusBadges ?? true)
      ? '[&_[data-driver-name]]:flex-none [&_[data-driver-name]]:w-max [&_[data-driver-name]]:max-w-[8.5rem]'
      : '[&_td[data-column=driverName]>div]:max-w-[8.5rem]';
  // With reactive columns the box hugs its content and is anchored right,
  // so a column that appears widens the relative to the left.
  const growLeft =
    (columnSettings?.popOutColumns ?? DEFAULT_RELATIVE_REACTIVE).length > 0;
  const pitStopDurations = usePitStopDuration();
  const pitExitPct = usePitLaneStore((s) => s.pitExitPct);
  const pitExitAfterSF = pitExitPct !== null && pitExitPct > 0.85;

  const isSingleMake = useIsSingleMake(
    !!settings?.carManufacturer?.hideIfSingleMake
  );
  const hideCarManufacturer = !!(
    settings?.carManufacturer?.hideIfSingleMake && isSingleMake
  );

  const isTeamRacing = useWeekendInfoTeamRacing();
  const trackLimitsMax = useTrackLimitsMax();

  const isCompact =
    generalSettings?.compactMode === 'compact' ||
    generalSettings?.compactMode === 'ultra';
  const tableBorderSpacing = isCompact
    ? 'border-spacing-y-0'
    : 'border-spacing-y-0.5';

  // Always render 2 * buffer + 1 rows (buffer above + player + buffer below)
  const totalRows = 2 * buffer + 1;

  const playerIndex = useMemo(
    () => standings.findIndex((result) => result.isPlayer),
    [standings]
  );

  const rows = useMemo(() => {
    if (playerIndex === -1) {
      return Array.from({ length: totalRows }, (_, index) => (
        <DriverInfoRow
          key={`empty-${index}`}
          carIdx={0}
          classColor={0}
          name="Franz Hermann"
          teamName={
            columnSettings?.teamName?.enabled && isTeamRacing ? '' : undefined
          }
          isPlayer={false}
          hasFastestTime={false}
          hidden={true}
          isMultiClass={false}
          displayOrder={columnSettings?.displayOrder}
          hiddenColumns={hiddenColumns}
          hasDriverRatings={hasDriverRatings}
          isAI={false}
          config={columnSettings}
          carNumber={
            (columnSettings?.carNumber?.enabled ?? true) ? '' : undefined
          }
          flairId={
            (columnSettings?.countryFlags?.enabled ?? true) ? 0 : undefined
          }
          carId={
            (columnSettings?.carManufacturer?.enabled ?? true) ? 0 : undefined
          }
          license={undefined}
          rating={undefined}
          currentSessionType=""
          iratingChangeValue={undefined}
          delta={(columnSettings?.delta?.enabled ?? true) ? 0 : undefined}
          fastestTime={
            columnSettings?.fastestTime?.enabled ? undefined : undefined
          }
          lastTime={columnSettings?.lastTime?.enabled ? undefined : undefined}
          lastTimeState={
            columnSettings?.lastTime?.enabled ? undefined : undefined
          }
          position={columnSettings?.position ? undefined : undefined}
          onPitRoad={false}
          onTrack={true}
          radioActive={false}
          tireCompound={columnSettings?.compound?.enabled ? 0 : undefined}
          numLapDeltasToShow={showLapDeltas ? shownLapDeltas : undefined}
          highlightColor={highlightColor}
          dnf={false}
          repair={false}
          penalty={false}
          slowdown={false}
          pitExitAfterSF={pitExitAfterSF}
          hideCarManufacturer={hideCarManufacturer}
          hasAnyDriverTag={hasAnyTag}
          hasAnyCountryFlag={hasAnyCountryFlag}
          compactMode={generalSettings?.compactMode}
        />
      ));
    }

    return Array.from({ length: totalRows }, (_, index) => {
      // Center the player in the middle of the display
      const centerIndex = Math.floor(totalRows / 2); // buffer
      const actualIndex = index - centerIndex + playerIndex;
      const result = standings[actualIndex];

      if (!result) {
        return (
          <DriverInfoRow
            key={`placeholder-${index}`}
            carIdx={0}
            classColor={0}
            name="Franz Hermann"
            teamName={
              columnSettings?.teamName?.enabled && isTeamRacing ? '' : undefined
            }
            isPlayer={false}
            hasFastestTime={false}
            hidden={true}
            isMultiClass={false}
            displayOrder={columnSettings?.displayOrder}
            hiddenColumns={hiddenColumns}
            hasDriverRatings={hasDriverRatings}
            isAI={false}
            config={columnSettings}
            carNumber={
              (columnSettings?.carNumber?.enabled ?? true) ? '' : undefined
            }
            flairId={
              (columnSettings?.countryFlags?.enabled ?? true) ? 0 : undefined
            }
            carId={
              (columnSettings?.carManufacturer?.enabled ?? true) ? 0 : undefined
            }
            license={undefined}
            rating={undefined}
            currentSessionType=""
            iratingChangeValue={undefined}
            delta={(columnSettings?.delta?.enabled ?? true) ? 0 : undefined}
            fastestTime={
              columnSettings?.fastestTime?.enabled ? undefined : undefined
            }
            lastTime={columnSettings?.lastTime?.enabled ? undefined : undefined}
            lastTimeState={
              columnSettings?.lastTime?.enabled ? undefined : undefined
            }
            position={columnSettings?.position ? undefined : undefined}
            onPitRoad={false}
            onTrack={true}
            radioActive={false}
            tireCompound={columnSettings?.compound?.enabled ? 0 : undefined}
            lastLap={undefined}
            numLapDeltasToShow={showLapDeltas ? shownLapDeltas : undefined}
            highlightColor={highlightColor}
            dnf={false}
            repair={false}
            penalty={false}
            slowdown={false}
            pitExitAfterSF={pitExitAfterSF}
            deltaDecimalPlaces={columnSettings?.delta?.precision}
            hideCarManufacturer={hideCarManufacturer}
            hasAnyDriverTag={hasAnyTag}
            hasAnyCountryFlag={hasAnyCountryFlag}
            compactMode={generalSettings?.compactMode}
          />
        );
      }

      return (
        <DriverInfoRow
          key={result.carIdx}
          carIdx={result.carIdx}
          resolvedTag={tagMap.get(result.carIdx)}
          hasAnyDriverTag={hasAnyTag}
          hasAnyCountryFlag={hasAnyCountryFlag}
          classColor={result.carClass.color}
          carNumber={
            (columnSettings?.carNumber?.enabled ?? true)
              ? result.driver?.carNum || ''
              : undefined
          }
          name={result.driver?.name || ''}
          teamName={
            columnSettings?.teamName?.enabled && isTeamRacing
              ? result.driver?.teamName || ''
              : undefined
          }
          isPlayer={result.isPlayer}
          hasFastestTime={result.hasFastestTime}
          position={result.classPosition}
          lap={result.lap}
          onPitRoad={result.onPitRoad}
          onTrack={result.onTrack}
          radioActive={result.radioActive}
          isLapped={result.lappedState === 'behind'}
          isLappingAhead={result.lappedState === 'ahead'}
          flairId={
            (columnSettings?.countryFlags?.enabled ?? true)
              ? result.driver?.flairId
              : undefined
          }
          lmuRating={result.driver?.lmuRating}
          lastTime={
            columnSettings?.lastTime?.enabled ? result.lastTime : undefined
          }
          fastestTime={
            columnSettings?.fastestTime?.enabled
              ? result.fastestTime
              : undefined
          }
          lastTimeState={
            columnSettings?.lastTime?.enabled ? result.lastTimeState : undefined
          }
          tireCompound={
            columnSettings?.compound?.enabled ? result.tireCompound : undefined
          }
          wheelCompounds={
            columnSettings?.compound?.enabled
              ? result.wheelCompounds
              : undefined
          }
          penaltyKind={result.penaltyKind}
          penaltySeconds={result.penaltySeconds}
          finishState={result.finishState}
          trackLimitsPoints={result.trackLimitsPoints}
          trackLimitsMax={trackLimitsMax}
          lmuVirtualEnergy={result.energyRemaining}
          carId={result.carId}
          lastPitLap={result.lastPitLap}
          lastLap={result.lastLap}
          carTrackSurface={result.carTrackSurface}
          prevCarTrackSurface={result.prevCarTrackSurface}
          isMultiClass={isMultiClass}
          currentSessionType={result.currentSessionType}
          license={result.driver?.license}
          rating={result.driver?.rating}
          iratingChangeValue={result.iratingChange}
          positionChange={result.positionChange}
          delta={
            (columnSettings?.delta?.enabled ?? true) ? result.delta : undefined
          }
          lapTimeDeltas={
            showLapDeltas
              ? (lapDeltasByCarIdx?.[result.carIdx]?.slice(-numLapDeltas) ?? [])
              : undefined
          }
          numLapDeltasToShow={showLapDeltas ? shownLapDeltas : undefined}
          displayOrder={columnSettings?.displayOrder}
          avgLapTime={
            columnSettings?.avgLapTime?.enabled
              ? avgLapTimes[result.carIdx]
              : undefined
          }
          hiddenColumns={hiddenColumns}
          hasDriverRatings={hasDriverRatings}
          isAI={result.driver?.isAI}
          config={columnSettings}
          highlightColor={highlightColor}
          dnf={result.dnf}
          pitRequested={result.pitRequested}
          repair={result.repair}
          penalty={result.penalty}
          slowdown={result.slowdown}
          pitStopDuration={pitStopDurations[result.carIdx]}
          pitExitAfterSF={pitExitAfterSF}
          deltaDecimalPlaces={columnSettings?.delta?.precision}
          hideCarManufacturer={hideCarManufacturer}
          compactMode={generalSettings?.compactMode}
          p2pDisplayState={p2pDisplayStates[result.carIdx]}
        />
      );
    });
  }, [
    standings,
    playerIndex,
    totalRows,
    columnSettings,
    hiddenColumns,
    hasDriverRatings,
    isMultiClass,
    highlightColor,
    hideCarManufacturer,
    p2pDisplayStates,
    isTeamRacing,
    trackLimitsMax,
    tagMap,
    hasAnyTag,
    hasAnyCountryFlag,
    generalSettings?.compactMode,
    showLapDeltas,
    shownLapDeltas,
    numLapDeltas,
    lapDeltasByCarIdx,
    avgLapTimes,
    pitStopDurations,
    pitExitAfterSF,
  ]);

  if (!isSessionVisible) return <></>;

  if (columnSettings?.showOnlyWhenOnTrack && !isDriving) {
    return <></>;
  }

  if (playerIndex === -1) {
    return (
      <FlagContour
        compactMode={isCompact}
        flags={{ enabled: flagContourStyle !== undefined }}
        {...flagContourStyle}
        backgroundOpacity={columnSettings?.background?.opacity ?? 0}
        borderWidth={borderWidth}
        fit={growLeft ? 'right' : undefined}
      >
        <TitleBar titleBarSettings={columnSettings?.titleBar} />
        {columnSettings?.headerBar && (settings.headerBar.enabled ?? false) && (
          <SessionBar
            settings={settings.headerBar}
            opacity={columnSettings?.foreground?.opacity}
            position="header"
          />
        )}
        <table
          className={`${growLeft ? 'w-max [&_td[data-column=driverName]]:max-w-none [&_td[data-column=driverName]]:w-auto [&_td[data-column=pitStatus]]:w-auto [&_[data-driver-name]]:mask-none ' + nameFit : 'w-full'} table-auto text-sm border-separate ${tableBorderSpacing} ${columnSettings?.gridLines ? '[&_td]:border-b [&_td]:border-white/10' : ''}`}
        >
          <tbody>{rows}</tbody>
        </table>
        {columnSettings?.footerBar && (settings.footerBar.enabled ?? true) && (
          <SessionBar
            settings={settings.footerBar}
            opacity={columnSettings?.foreground?.opacity}
            position="footer"
          />
        )}
      </FlagContour>
    );
  }

  return (
    <FlagContour
      compactMode={isCompact}
      flags={{ enabled: flagContourStyle !== undefined }}
      {...flagContourStyle}
      backgroundOpacity={columnSettings?.background?.opacity ?? 0}
      borderWidth={borderWidth}
      fit={growLeft ? 'right' : undefined}
    >
      <TitleBar titleBarSettings={columnSettings?.titleBar} />
      {columnSettings?.headerBar && (settings.headerBar.enabled ?? false) && (
        <SessionBar
          settings={settings.headerBar}
          opacity={columnSettings?.foreground?.opacity}
          position="header"
        />
      )}
      <table
        className={`${growLeft ? 'w-max [&_td[data-column=driverName]]:max-w-none [&_td[data-column=driverName]]:w-auto [&_td[data-column=pitStatus]]:w-auto [&_[data-driver-name]]:mask-none ' + nameFit : 'w-full'} table-auto text-sm border-separate ${tableBorderSpacing} ${columnSettings?.gridLines ? '[&_td]:border-b [&_td]:border-white/10' : ''}`}
      >
        <tbody>{rows}</tbody>
      </table>
      {columnSettings?.footerBar && (settings.footerBar.enabled ?? true) && (
        <SessionBar
          settings={settings.footerBar}
          opacity={columnSettings?.foreground?.opacity}
          position="footer"
        />
      )}
    </FlagContour>
  );
};
