from pathlib import Path
from html.parser import HTMLParser
import unittest
ROOT=Path(__file__).resolve().parents[1]
class Document(HTMLParser):
 def __init__(self):
  super().__init__(); self.ids=[];self.links=[];self.images=[];self.h1=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id'in a:self.ids.append(a['id'])
  if tag=='a':self.links.append(a.get('href',''))
  if tag=='img':self.images.append(a)
  if tag=='h1':self.h1+=1
class Content(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.text=(ROOT/'index.html').read_text();cls.doc=Document();cls.doc.feed(cls.text)
 def test_identity(self):
  self.assertIn('게임개발자',self.text)
  self.assertIn('UX가 좋은 게임을 기획하고 개발합니다',self.text)
  script=(ROOT/'app.js').read_text()
  self.assertIn("about:['변준영','UX가 좋은 게임을 기획하고 개발합니다','atlas']",script)
  self.assertIn("about:'게임개발자'",script)
  self.assertNotIn('게임 클라이언트 개발 · 한국공학대학교 게임공학과',script)
  self.assertIn('한국공학대학교 게임공학과 재학',self.text)
 def test_structure(self):
  self.assertEqual(1,self.doc.h1);self.assertEqual(len(self.doc.ids),len(set(self.doc.ids)))
  for href in self.doc.links:
   if href.startswith('#'):self.assertIn(href[1:],self.doc.ids)
 def test_topics(self):
  for t in ['CS와 메모리','자료구조와 알고리즘','렌더링 파이프라인','물리와 게임 AI','한국공학대학교 게임공학과']:
   self.assertIn(t,self.text)
 def test_preserved(self):
  for t in ['href="#games"','href="#tools"','href="#lead"','CoreDawn','모두의 카페','shared-context-public','ai-hub-public']:
   self.assertIn(t,self.text)
 def test_privacy(self):
  for t in ['drive.google.com','135by135by','Interactive_SceneEditer','C:\\Users\\','api_key','ghp_']:
   self.assertNotIn(t,self.text)
 def test_heading_whitespace(self):
  import re
  for heading in re.findall(r'<h[1-6]\b[^>]*>.*?</h[1-6]>',self.text):
   self.assertNotRegex(heading,r'<br>[^\s]')
 def test_star_map(self):
  import re
  self.assertNotIn('id="knowledge"',self.text)
  for key,expected in {
   'atlas':['work','lead','tools'],
   'work':['coredawn','chaos-tank-arena','yutochess','cafe'],
   'tools':['collaboration-case','hub'], 'lead':['programs','community','creating'],
   'record':['foundation','network','events']
  }.items():
   section=self.text.split('<section id="'+key+'"')[1].split('</section>')[0]
   self.assertEqual(re.findall(r'href="#([^"]+)"',section.split("</nav>")[0]),expected)
  tools=self.text.split('<section id="tools"')[1].split('</section>')[0]
  self.assertEqual(re.findall(r'href="([^"]+)"',tools),['#collaboration-case','#hub'])
  activity=self.text.split('<section id="activity"')[1].split('</section>')[0]
  self.assertNotIn('2024',activity)
 def test_portfolio_repository_links(self):
  import re
  script=(ROOT/'app.js').read_text()
  source=script.split('const source={',1)[1].split('};',1)[0]
  case_links=script.split('const caseLinks={',1)[1].split('};',1)[0]
  for key,repo in [('coredawn','CoreDawn'),('chaos-tank-arena','Chaos_Tank_Arena_OpenGL'),('yutochess','2DGP26_TermProj-Yutochess')]:
   self.assertRegex(source, r"(?<![\w-])(?:'"+re.escape(key)+r"'|"+re.escape(key)+r"):'"+re.escape(repo)+r"'")
  for key,repo in [('cafe','ai-hack-gameJam'),('hub','ai-hub-public')]:
   line=next(s for s in case_links.splitlines() if s.strip().startswith(key+':'))
   self.assertIn("'"+repo+"'",line)
   self.assertEqual(len(re.findall(r"\['[^']+','[^']+'\]",line)),2)
  self.assertNotIn("'/Jun1188/AI-Hub'",case_links)
  for name in ['cafe','chaos-tank-arena','yutochess','ai-hub']:
   self.assertTrue((ROOT/'projects'/f'{name}.html').is_file())
 def test_arrival_effect(self):
  script=(ROOT/'app.js').read_text()
  for value in ["if(!firstStar){","arrival:rect.width*.60","arrival ? 520","id:'arrival-zoom',duration:560","scale:'1.30'","scale:'1.22'","if(enteringAtlas&&moving)"]:
   self.assertIn(value,script)
  self.assertNotIn("scale:'1.18'",script)
  self.assertIn("-webkit-tap-highlight-color:transparent",(ROOT/'style.css').read_text())
 def test_orbit_input_contract(self):
  script=(ROOT/'app.js').read_text()
  style=(ROOT/'style.css').read_text()
  for value in ['control.draggable=false','updateOrbitHits(geometry)','event.key===\'Enter\'','Math.hypot(x-ox,y-oy)/2-3','orbit.addEventListener(\'dragstart\'']:
   self.assertIn(value,script)
  self.assertIn('.sky-wheel .orbit-hit',style)
  self.assertIn('[data-sweeping]',style)
 def test_default_motion_and_fullscreen(self):
  script=(ROOT/'app.js').read_text()
  style=(ROOT/'style.css').read_text()
  for value in ['setMotion(true);','document.documentElement.requestFullscreen()','event.isTrusted','autoFullscreenAttempted=true','fullscreenchange','startFullscreen(event)','fullscreenHint.hidden=true','performance.now()-lastFullscreenExit>500']:
   self.assertIn(value,script)
  self.assertIn('id="fullscreen" type="button"',self.text)
  self.assertIn('전체화면으로 보기',self.text)
  self.assertIn("active?'전체화면 끄기':'전체화면으로 보기'",script)
  self.assertIn('id="fullscreen-hint" role="status" hidden',self.text)
  self.assertIn('#fullscreen-hint{position:fixed',style)
  self.assertIn("if(enteringAtlas&&moving)",script)
 def test_back_navigation_transition(self):
  script=(ROOT/'app.js').read_text()
  for value in ['function isReturnRoute','const returning=!initial&&isReturnRoute','!returning && !caption.hidden','[data-departing]','returning || card===incoming','branches.length>1&&!returning',"id:'orbit-return',duration:230",'delay:returning?0:165','trigger.focus({preventScroll:true})']:
   self.assertIn(value,script)
  self.assertIn("scale:'1.30'",script)
  self.assertNotIn('arrival-radiance',script)
  self.assertNotIn('arrival-transit',script)
 def test_game_demo_buttons_removed(self):
  script=(ROOT/'app.js').read_text()
  self.assertIn("!['chaos-tank-arena','coredawn','yutochess'].includes(key)",script)
  self.assertIn("'수정 전후 비교'",script)
  self.assertIn("'디버깅 예시'",script)
 def test_collaboration_explanation(self):
  section=self.text.split('<section id="collaboration-case"')[1].split('</section>')[0]
  self.assertIn('같은 문제를 다시 조사하지 않고 작업을 이어가도록',section)
  self.assertNotIn('수정 근거',section)
  self.assertIn('해결 방법',section)
 def test_credible_comparisons(self):
  for name in ['cafe','orders']:
   text=(ROOT/'projects'/f'{name}.html').read_text()
   self.assertNotIn('100% 감소',text)
   self.assertNotIn('class="impact"',text)
  for name in ['ai-hub','coredawn','chaos-tank-arena','enemy','flow','yutochess']:
   text=(ROOT/'projects'/f'{name}.html').read_text()
   self.assertNotRegex(text,r'[0-9.]+% (?:감소|개선|절감)')
  self.assertIn('“살짝 달아요.”',(ROOT/'projects'/'cafe.html').read_text())
 def test_yutochess_behavior_tree(self):
  text=(ROOT/'projects/yutochess.html').read_text()
  for key in ['id="behavior-tree"','UI 행동 트리 코드','게임마스터 코드','정찰병 추적 코드','40회 탐색','최대 3단계']:
   self.assertIn(key,text)
  self.assertIn('7c6f8f697094b6d4d9bb003be6e132c56f0bbfbb/run-test/engine.py#L2187-L2275',text)
 def test_hub_technical_summary(self):
  text=(ROOT/'projects/ai-hub.html').read_text()
  doc=Document();doc.feed(text)
  self.assertEqual(len(doc.ids),len(set(doc.ids)))
  for panel in ['overview','architecture','memory','skills','rsi','rea','debug','studio','queue']:
   self.assertIn(panel,doc.ids)
   self.assertIn('#'+panel,doc.links)
  for value in ['10.549','3.968','3.141','1.136','0.7407','0.2189','180.481','76.187','30.95','74.06','46,389','41,408','146','325','0/384','2,114','9,181']:
   self.assertIn(value,text)
  for boundary in ['시험용으로 만든 60문항','자동 적용 보류','코드 커버리지나 기능 완료율이 아닙니다','다른 PC의 설치']:
   self.assertIn(boundary,text)
  overview=text.split('<article id="overview"')[1].split('</article>')[0]
  latest=overview.split('<section id="latest"')[1].split('<section id="supplement"')[0]
  supplement=overview.split('<section id="supplement"')[1].split('<section id="earlier-results"')[0]
  earlier=overview.split('<section id="earlier-results"')[1]
  self.assertEqual(overview.count('class="measure-card"'),19)
  self.assertNotIn('<small>2026.12.',overview)
  self.assertNotIn('12/31 ·',overview)
  self.assertNotIn('12/30 ·',overview)
  self.assertEqual(overview.count('<summary>측정 환경과 출처</summary>'),3)
  self.assertNotIn('<div class="hub-status">',overview)
  self.assertEqual(earlier.count('class="measure-card"'),6)
  self.assertEqual(supplement.count('class="measure-card"'),5)
  for group in ['latest','supplement','earlier-results']:
   self.assertIn(group,doc.ids)
   self.assertNotIn('#'+group,doc.links)
  self.assertIn("legacyResult?'#overview'",text)
  self.assertNotIn('같은 작업의 실행 횟수',text)
  for value in ['10,595','4,298','59.43%','30/30','49/64','24/64','39/64','56.111','519.1','575.2']:
   self.assertIn(value,supplement)
  self.assertNotIn('릴리스 검토 · 보고서 작성 시점',supplement)
  self.assertNotIn('class="supplement-release"',supplement)
  self.assertNotIn('로컬 모델 교체와 원복',supplement)
  for boundary in ['검토 후보','기존 방식 유지','청구 비용은 아닙니다','전체 게임 프레임 지연','다른 PC의 실제 수신']:
   self.assertIn(boundary,supplement)
  arch=text.split('<article id="architecture"')[1].split('</article>')[0]
  self.assertEqual(arch.count('class="hub-layer"'),4)
  self.assertEqual(latest.count('class="measure-card"'),8)
  for value in ['848.7','612.4','31.7','13.5','39.72','3.84','10,635','2,280','149 → 156','9.994','1,838.5','a084cf77']:
   self.assertIn(value,latest)
  for boundary in ['별도 성능 후보','원본 반영 보류','실제 청구액은 아닙니다','앱 설치·실제 GPU·Blender 검증은 미수행']:
   self.assertIn(boundary,latest)
  for private in ['drive.google.com','135by135by','C:\\Users\\','api_key','ghp_','Jun1188/AI-Hub/blob/main']:
   self.assertNotIn(private,text)
 def test_profile(self):
  import re
  section=self.text.split('<section id="about"')[1].split('</section>')[0]
  self.assertEqual(section.count('<article>'),2)
  self.assertEqual(section.count('class="beacon"'),4)
  self.assertEqual(section.count('class="abstract"'),3)
  self.assertEqual(section.count('class="milestone"'),3)
  for key in ['record','activity','contact','coredawn','chaos-tank-arena']:
   self.assertIn('href="#'+key+'"',section)
  for keyword in ['PlayX4','UniJam','GXG','게임 기획','AI 활용','개발자 커뮤니티','한국공학대학교 게임공학과']:
   self.assertIn(keyword,section)
 def test_recent_public_examples_and_rendering(self):
  import json
  activity=self.text.split('<section id="activity"')[1].split('</section>')[0]
  snapshot=json.loads((ROOT/'data/github-activity.json').read_text())
  self.assertIn('GitHub 기여 기록',activity)
  self.assertIn('집계 기준: '+snapshot['as_of'],activity)
  self.assertIn('chaos-tank-arena',self.doc.ids)
  self.assertIn('yutochess',self.doc.ids)
  self.assertIn('https://github.com/Jun1188/Chaos_Tank_Arena_OpenGL/pull/3',self.doc.links)
  self.assertIn('https://github.com/Jun1188/2DGP26_TermProj-Yutochess',self.doc.links)
 def test_images(self):
  for i in self.doc.images:self.assertTrue(i.get('alt'));self.assertTrue(i.get('width'));self.assertTrue(i.get('height'))
if __name__=='__main__':unittest.main()

