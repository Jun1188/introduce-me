#!/usr/bin/env python3
"""Render the audited local calendar snapshot into index.html, without runtime fetch."""
from pathlib import Path
from datetime import date
import json,re,html
ROOT=Path(__file__).resolve().parents[1]
d=json.loads((ROOT/'data/github-activity.json').read_text());p=ROOT/'index.html';s=p.read_text()
highlights=re.search(r'<div class="contribution-highlights">.*?</div>',s).group()
months={m['month']:m for y in d['years'] for m in y['months']}
opening=re.search(r'<section id="activity"[^>]*>.*?<div class="active-months">',s,re.S)
if not opening:raise ValueError("Existing activity chapter structure missing")
parts=[opening.group()]
ranked=[row for row in d['active_months_ranked'] if not row['month'].startswith('2024-')]
for row in ranked[:3]:
 m=months[row['month']];year,month=map(int,m['month'].split('-'));incomplete='' if m['complete_month'] else f' · {d["as_of"]}까지'
 parts.append(f'<article class="activity-month"><h3>{year}년 {month}월</h3><p class="month-total">{m["count"]:,}회 기여 · 활동 {m["active_days"]}일{incomplete}</p><div class="calendar-weekdays" aria-hidden="true">'+''.join('<span>'+x+'</span>' for x in '일월화수목금토')+'</div><div class="month-calendar">')
 first=date.fromisoformat(m['days'][0]['date']);padding=(first.weekday()+1)%7
 parts.extend(['<span class="pad" aria-hidden="true"></span>']*padding)
 for day in m['days']:
  label=f'{day["date"]}: 기여 {day["count"]}회'
  parts.append(f'<span data-date="{day["date"]}" data-count="{day["count"]}" data-level="{day["level"]}" role="img" aria-label="{label}" title="{label}"></span>')
 parts.append('</div><details class="day-counts"><summary>날짜별 수치 보기</summary><ul>')
 for day in m['days']:
  if day['count']:parts.append(f'<li>{day["date"]}: {day["count"]}회</li>')
 parts.append('</ul><p class="note">기여 0회인 날짜는 생략했습니다.</p></details></article>')
parts.append('</div><p class="activity-legend">색상: GitHub 기여 단계. 각 칸에서 날짜별 기여 수를 확인할 수 있습니다.</p><p class="activity-source">'+'활동이 많았던 달부터 표시합니다(기여 0회인 달 제외).'+ '</p><div class="activity-years">')
for y in reversed(d['years']):
 if str(y['year']) == '2024':continue
 parts.append(f'<details><summary>{y["year"]}년 · {y["count"]:,}회 기여 · 활동 {y["active_days"]}일</summary><p class="note">집계 범위 {y["observed_from"]} ~ {y["observed_through"]}</p><ul class="year-months">')
 for m in y['months']:
  if m['count']:
   parts.append(f'<li>{int(m["month"].split("-")[1])}월 <strong>{m["count"]:,}회</strong> · {m["active_days"]}일</li>')
 parts.append('</ul></details>')
parts.append('</div><h3>주요 프로젝트 변경 내역</h3>'+highlights+'<p class="activity-source">위 사례는 공개 저장소의 주요 변경 내역이며, 날짜별 기여 수와 개별 프로젝트의 작업량은 별개입니다.</p><p class="activity-source">'+'GitHub 공개 프로필의 기여 수입니다. 커밋 외에 PR·이슈 및 익명화된 비공개 기여도 포함될 수 있습니다.'+f' 집계 기준: {d["as_of"]}. 최신 수치는 GitHub 프로필에서 확인할 수 있습니다.</p><a class="text-link" href="https://github.com/Jun1188">GitHub 공개 프로필 · 활동 대시보드 보기 ↗</a></div></details></section>')
block=''.join(parts)
s,n=re.subn(r'<section id="activity".*?</section>',lambda _:block,s,count=1,flags=re.S)
if n!=1:raise ValueError("Expected exactly one activity chapter")
p.write_text(s)

