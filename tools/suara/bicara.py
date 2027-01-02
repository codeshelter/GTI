"""Speaks naskah.py with the Supertonic 3 voice model. bicara.py OUT MODEL_DIR [part/parts]; finished lines are kept."""
import sys, pathlib, json, hashlib, numpy as np, sherpa_onnx
from alat import save, resample, SR
import naskah as N
OUT, D = pathlib.Path(sys.argv[1]), sys.argv[2]; part, parts = map(int, (sys.argv[3] if len(sys.argv) > 3 else '0/1').split('/')); OUT.mkdir(parents=True, exist_ok=True)
L = [(f'{s}_{k}', v, sp, t) for s, (v, sp, d) in N.RADIO.items() for k, t in d.items()]
L += [(f'kabar_{k}', (0, 8)[i % 2], 1.03, t) for i, (k, t) in enumerate(N.KABAR.items())]
L += [(f'iklan_{k}_{i}', v, sp, t) for k, d in N.IKLAN.items() for i, (v, sp, t) in enumerate(d)]
L += [(f'jalan_{k}', v, sp, t) for k, (v, sp, t) in N.JALAN.items()]
L += [(f'ramai_{i}', (i * 7 + 3) % 10, 1.0 + 0.05 * (i % 4), t) for i, t in enumerate(N.RAMAI)]
if __name__ == '__main__':
    p = lambda f: f'{D}/{f}'
    t = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=p('duration_predictor.int8.onnx'), text_encoder=p('text_encoder.int8.onnx'), vector_estimator=p('vector_estimator.int8.onnx'), vocoder=p('vocoder.int8.onnx'), tts_json=p('tts.json'), unicode_indexer=p('unicode_indexer.bin'), voice_style=p('voice.bin')), num_threads=1)))
    for i, (k, sid, sp, text) in enumerate(L):
        f = OUT / f'{k}.wav'; h = OUT / f'{k}.txt'; key = hashlib.md5(f'{sid}|{sp}|{text}'.encode()).hexdigest()
        if i % parts != part or (f.exists() and h.exists() and h.read_text() == key): continue
        g = sherpa_onnx.GenerationConfig(); g.sid = sid; g.num_steps = 16; g.speed = sp; g.extra = {'lang': 'id'}; a = t.generate(text, g); assert a.sample_rate == SR, a.sample_rate
        save(f, np.array(a.samples)); h.write_text(key)
