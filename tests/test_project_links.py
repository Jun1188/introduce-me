from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
s = runpy.run_path(str(ROOT/'scripts/refresh_project_links.py'))
render, start, end = s['render'], s['START'], s['END']
before = '<a href="https://github.com/Jun1188/Already/pull/3">Manual card</a>'
after = '<h2>Other chapter</h2>'


def repo(name='New-Game', **kw):
    return dict(dict(name=name, owner={'login':'Jun1188'}, full_name='Jun1188/'+name,
                     html_url='https://github.com/Jun1188/'+name, private=False, visibility='public',
                     archived=False, fork=False, disabled=False, topics=['portfolio']), **kw)


class ProjectLinksTests(unittest.TestCase):
    def test_only_public_owned_opted_in_links(self):
        source = before + start + end + after
        rows = [repo(), repo('Already'), repo('Private', private=True), repo('Archived', archived=True),
                repo('Fork', fork=True), repo('Other', owner={'login':'Other'}),
                repo('Untagged', topics=[]), repo('Disabled', disabled=True)]
        output, n = render(source, rows)
        self.assertEqual(n, 1)
        self.assertIn('https://github.com/Jun1188/New-Game', output)
        self.assertTrue(output.startswith(before + start))
        self.assertTrue(output.endswith(end + after))
        self.assertEqual(render(output, rows), (output, 1))
        self.assertEqual(render(output, []), (source, 0))

    def test_invalid_identity_fails_closed(self):
        with self.assertRaises(ValueError):
            render(start + end, [repo(html_url='https://example.com')])
        with self.assertRaises(ValueError):
            render('no markers', [repo()])


if __name__ == '__main__':
    unittest.main()
