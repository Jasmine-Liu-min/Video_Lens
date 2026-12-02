"""Optional local speech recognition. Requires: pip install faster-whisper.
Use only media you are authorized to process. Model download may be needed on first run.
"""
import argparse, json
from pathlib import Path

def main():
    p=argparse.ArgumentParser(description='Transcribe local authorized media into Video Lens JSON.')
    p.add_argument('input',type=Path)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--model',default='small')
    p.add_argument('--language',default=None)
    p.add_argument('--device',choices=['cpu','cuda'],default='cpu')
    args=p.parse_args()
    if not args.input.is_file(): p.error('Input file not found.')
    if args.out.resolve()==args.input.resolve(): p.error('Output cannot overwrite input.')
    if args.out.exists(): p.error('Output already exists; choose a new path.')
    from faster_whisper import WhisperModel
    model=WhisperModel(args.model,device=args.device,compute_type='int8' if args.device=='cpu' else 'float16')
    segments,info=model.transcribe(str(args.input),language=args.language,vad_filter=True)
    body=[]
    for s in segments:
        if s.text.strip(): body.append({'from':s.start,'to':s.end,'content':s.text.strip()})
    if not body: raise SystemExit('No speech segments found.')
    with args.out.open('x',encoding='utf-8') as f: json.dump({'body':body},f,ensure_ascii=False,indent=2)
    print(f'Saved {len(body)} segments to {args.out}')
if __name__=='__main__': main()
