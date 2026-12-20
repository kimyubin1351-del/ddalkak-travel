// ============================================================
// 딸깍여행 V2.0 — 여행 완성도 점수 (100점, 7개 항목)
// ------------------------------------------------------------
// 1. 예산 적합도      20점
// 2. 일정 밀도·여유    15점
// 3. 동선 효율        15점
// 4. 콘셉트 적합도     15점
// 5. 장소 데이터 검증  15점  ← 샘플/템플릿은 "검증 미완료"로 0점 처리
// 6. 날씨 대응력      10점
// 7. 예약 준비도      10점
// ============================================================

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function fmtKRW(n) {
  return '₩' + Math.round(n || 0).toLocaleString('ko-KR');
}

const PACE_TARGET = { relaxed: 4, balanced: 5, packed: 6 };

export function scorePlan(plan, trip, c) {
  const input = trip.input;
  const items = [];

  // 1) 예산 적합도 (20)
  let budgetScore = 10;
  let budgetDetail = '예산이 입력되지 않아 중립값을 적용했습니다.';
  if (c.budget > 0) {
    if (!c.isOverBudget) {
      const ratio = c.budget > 0 ? c.budgetDiff / c.budget : 0;
      budgetScore = 20;
      budgetDetail = '예상 비용 ' + fmtKRW(c.totalCost) + ' ≤ 예산 ' + fmtKRW(c.budget) + ' (여유 ' + fmtKRW(c.budgetDiff) + ')';
      if (ratio < 0.05) budgetDetail += ' · 예산에 거의 맞춤';
    } else {
      const overRatio = (c.totalCost - c.budget) / c.budget;
      budgetScore = clamp(Math.round(20 * (1 - Math.min(1, overRatio * 2))), 0, 19);
      budgetDetail = '예산 초과 ' + fmtKRW(c.totalCost - c.budget) + ' (예상 ' + fmtKRW(c.totalCost) + ' / 예산 ' + fmtKRW(c.budget) + ')';
    }
  }
  items.push({ key: 'budget', label: '예산 적합도', score: budgetScore, max: 20, status: 'calculated', statusLabel: '계산됨', detail: budgetDetail });

  // 2) 일정 밀도·여유 (15)
  const target = PACE_TARGET[c.pace] || 5;
  const diff = Math.abs(c.avgItemsPerDay - target);
  let paceScore = clamp(Math.round(15 - diff * 4), 3, 15);
  const paceLabel = c.pace === 'relaxed' ? '여유' : (c.pace === 'packed' ? '알찬' : '보통');
  items.push({
    key: 'pace', label: '일정 밀도·여유', score: paceScore, max: 15, status: 'calculated', statusLabel: '계산됨',
    detail: '일평균 ' + c.avgItemsPerDay.toFixed(1) + '곳 · 목표 ' + target + '곳(' + paceLabel + ' 코스)'
  });

  // 3) 동선 효율 (15)
  let routeScore;
  let routeStatus = 'calculated';
  let routeStatusLabel = '계산됨';
  let routeDetail;
  if (!c.hasCoords) {
    routeScore = 6;
    routeStatus = 'estimated';
    routeStatusLabel = '추정치';
    routeDetail = '좌표 정보 없음(템플릿 모드) — TourAPI 연동 후 실제 이동 거리·시간으로 계산됩니다.';
  } else {
    const avgMin = c.avgTravelMinPerDay;
    if (avgMin <= 45) routeScore = 15;
    else if (avgMin <= 70) routeScore = 13;
    else if (avgMin <= 100) routeScore = 11;
    else if (avgMin <= 140) routeScore = 8;
    else if (avgMin <= 180) routeScore = 5;
    else routeScore = 3;
    routeDetail = '일평균 이동 ' + c.avgTravelMinPerDay.toFixed(0) + '분 · ' + c.avgDistancePerDay.toFixed(1) + 'km (하버사인 근사치 × 도로계수 1.28)';
  }
  items.push({ key: 'route', label: '동선 효율', score: routeScore, max: 15, status: routeStatus, statusLabel: routeStatusLabel, detail: routeDetail });

  // 4) 콘셉트 적합도 (15)
  const conceptScore = clamp(Math.round((c.conceptAvg / 5) * 15), 0, 15);
  items.push({
    key: 'concept', label: '콘셉트 적합도', score: conceptScore, max: 15, status: 'calculated', statusLabel: '계산됨',
    detail: '선택 장소의 콘셉트 가중치 평균 ' + c.conceptAvg.toFixed(1) + ' / 5.0'
  });

  // 5) 장소 데이터 검증 (15) — 미검증 항목 감점 + "검증 미완료" 표기
  const verifiedRatio = c.placeCount > 0 ? c.verifiedCount / c.placeCount : 0;
  let verifiedScore = Math.round(verifiedRatio * 15);
  let verifiedStatus = verifiedRatio >= 1 ? 'verified' : 'unverified';
  let verifiedStatusLabel = verifiedRatio >= 1 ? '검증 완료' : '검증 미완료';
  let verifiedDetail;
  if (verifiedRatio >= 1) {
    verifiedDetail = '모든 장소가 TourAPI·카카오 등 실데이터로 확인되었습니다.';
  } else if (plan.dataMode === 'template') {
    verifiedDetail = 'TourAPI 연동 전 템플릿 슬롯입니다. 실제 장소 정보가 아니므로 0점 처리됩니다.';
  } else {
    verifiedDetail = '샘플 데이터 ' + (c.placeCount - c.verifiedCount) + '/' + c.placeCount + '곳 — TourAPI 연동 전이라 실제 영업 정보 검증이 완료되지 않았습니다. (감점)';
  }
  items.push({ key: 'verified', label: '장소 데이터 검증', score: verifiedScore, max: 15, status: verifiedStatus, statusLabel: verifiedStatusLabel, detail: verifiedDetail });

  // 6) 날씨 대응력 (10)
  let weatherScore;
  let weatherDetail;
  if (c.outdoorCount === 0) {
    weatherScore = 8;
    weatherDetail = '야외 일정 없음 — 실내 위주 일정으로 날씨 영향이 적습니다.';
  } else {
    weatherScore = clamp(Math.round((c.outdoorWithAltCount / c.outdoorCount) * 10), 0, 10);
    weatherDetail = '야외 일정 ' + c.outdoorCount + '곳 중 실내 대체 가능 ' + c.outdoorWithAltCount + '곳';
  }
  items.push({ key: 'weather', label: '날씨 대응력', score: weatherScore, max: 10, status: 'estimated', statusLabel: '추정치', detail: weatherDetail + ' · 기상청 연동 전 수동 미리보기 기준' });

  // 7) 예약 준비도 (10)
  let bookingScore;
  let bookingDetail;
  if (c.bookingRequiredCount === 0) {
    bookingScore = 10;
    bookingDetail = '예약이 필요한 항목이 없습니다.';
  } else {
    bookingScore = clamp(Math.round(3 + 7 * (c.bookingDoneCount / c.bookingRequiredCount)), 0, 10);
    bookingDetail = '예약 필요 ' + c.bookingRequiredCount + '건 중 ' + c.bookingDoneCount + '건 완료';
  }
  items.push({ key: 'booking', label: '예약 준비도', score: bookingScore, max: 10, status: 'estimated', statusLabel: '추정치', detail: bookingDetail });

  let total = 0;
  for (let i = 0; i < items.length; i++) total += items[i].score;

  let grade = '보완 필요';
  if (total >= 85) grade = '매우 좋음';
  else if (total >= 70) grade = '좋음';
  else if (total >= 55) grade = '보통';

  return {
    total: total,
    max: 100,
    grade: grade,
    items: items,
    hasUnverified: verifiedRatio < 1
  };
}
