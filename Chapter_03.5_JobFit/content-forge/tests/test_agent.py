import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from pydantic import ValidationError
from agent import ForgeOutput, editorial_checks, read_reference, save_output


def fixture():
    ig = dict(headline='LangChain or LangGraph?', subtitle='A practical learning sequence for QA engineers.', points=[dict(label='Start with LangChain', detail='Learn models, tools and structured output.'), dict(label='Add LangGraph', detail='Control state, routing and human approval.'), dict(label='Build a QA workflow', detail='Connect test reports, logs and defect triage.')], takeaway='Build agents first. Orchestrate workflows next.', accent='green', caption=('Build a small agent, then add controlled workflow execution. ' * 8).strip()+'\n#QA #AITesting', hashtags=['#QA','#AITesting'])
    ig['image_prompt'] = 'Create a 1080 × 1920 clean editorial poster: '+ ' | '.join([ig['headline'],ig['subtitle'],*[v for p in ig['points'] for v in p.values()],ig['takeaway']])
    return dict(strategy=dict(pattern='Industry reality check',audience='QA engineers',central_argument='Learn agent basics before orchestration.',primary_emotion='Curiosity',shared_insights=['Learn tools','Control state','Build a real workflow']),linkedin=dict(linkedin_post=('A test report can provide useful evidence but needs engineering judgment. '*16).strip()+'\n#QA',image_headline='Build agents. Orchestrate workflows.',image_prompt='A square 1080 × 1080 cream editorial poster with a diagram. Exact headline: Build agents. Orchestrate workflows.',alternative_hooks=['Can your tests investigate failures?','Learn workflows, not just tools.'],first_comment='Start with one small failure analysis project.',hashtags=['#QA']),instagram=ig,medium=dict(title='Building controlled AI workflows for QA',subtitle='A practical approach to agents and orchestration',article_markdown='## Agent fundamentals\n\n'+('Use small controlled examples to learn the basics before adding orchestration. '*64),seo_title='AI workflows for QA',seo_description='Learn a practical sequence for building QA agents.',tags=['QA','LangChain','LangGraph'],cover_prompt='Design a 16:9 clean technical editorial illustration showing test reports, an AI agent and a controlled graph.'),needs_review=[])


class OfflineTests(unittest.TestCase):
    def test_reference(self):
        self.assertIn('Contrarian practitioner', read_reference())

    def test_schema(self):
        d=fixture(); d['instagram']['points'].pop()
        with self.assertRaises(ValidationError): ForgeOutput(**d)

    def test_hashtag_validation(self):
        d=fixture(); d['instagram']['hashtags']=['bad tag']
        with self.assertRaises(ValidationError): ForgeOutput(**d)

    def test_clean_checks(self):
        self.assertEqual(editorial_checks(ForgeOutput(**fixture())),[])

    def test_flags(self):
        d=fixture(); d['linkedin']['alternative_hooks']=['same','same']; d['medium']['article_markdown']='word '*110
        issues=editorial_checks(ForgeOutput(**d))
        self.assertTrue(any('duplicated' in x for x in issues)); self.assertTrue(any('Medium:' in x for x in issues))

    def test_export_and_png(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=save_output('../../QA: Example',ForgeOutput(**fixture()),Path(tmp))
            self.assertEqual(path.parent,Path(tmp))
            self.assertEqual(len([f for f in path.rglob('*') if f.is_file()]),12)
            with Image.open(path/'instagram/poster-1080x1920.png') as im:
                self.assertEqual(im.size,(1080,1920)); self.assertEqual(im.format,'PNG')
            self.assertTrue((path/'medium/article.md').read_text().startswith('# Building controlled'))
            self.assertEqual(json.loads((path/'content.json').read_text())['review_notes'],[])

    def test_long_poster_text(self):
        d=fixture(); d['instagram']['headline']='W'*72; d['instagram']['subtitle']='W'*110
        for p in d['instagram']['points']: p.update(label='W'*38,detail='W'*105)
        d['instagram']['takeaway']='W'*110
        with tempfile.TemporaryDirectory() as tmp:
            path=save_output('Stress test',ForgeOutput(**d),Path(tmp))
            self.assertTrue((path/'instagram/poster-1080x1920.png').exists())

if __name__=='__main__': unittest.main()
