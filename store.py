"""Durable small-site SQLite snapshots, conditional writes, private Blob only."""
import os, re, requests, tempfile
from pathlib import Path

class Snapshot:
    def __init__(self):
        self.root = Path(tempfile.mkdtemp())
        self.path = self.root/'state.sqlite'
        self.test = os.getenv('LOCAL_TEST')=='1' and not os.getenv('VERCEL')
        self.key = 'v1/state.sqlite'
        if not self.test:
            token=os.environ['BLOB_READ_WRITE_TOKEN']
            store=token.split('_')[3].lower()
            assert re.fullmatch('[a-z0-9]+',store)
            self.base='https://'+store+'.private.blob.vercel-storage.com/'
            self.auth={'Authorization':'Bearer '+token}

    def load(self):
        if self.test:return
        r=requests.get(self.base+self.key+'?cache=0',headers=self.auth,timeout=12,allow_redirects=False)
        if r.status_code==404:
            self.etag=None
            self.before=b''
            self.path.unlink(missing_ok=True)
        elif r.status_code==200 and r.content.startswith(b'SQLite format 3'):
            self.etag=r.headers['etag']
            self.before=r.content
            self.path.write_bytes(r.content)
        else:raise RuntimeError('Private storage read failed')

    def upload(self,key,data,etag=None):
        if self.test:return
        headers={**self.auth,'x-api-version':'13','x-vercel-blob-access':'private',
                 'x-add-random-suffix':'0','x-allow-overwrite':'0','x-content-type':'application/octet-stream'}
        if etag:headers.update({'x-if-match':etag,'x-allow-overwrite':'1'})
        r=requests.put('https://vercel.com/api/blob/',params={'pathname':key},headers=headers,data=data,timeout=20,allow_redirects=False)
        if r.status_code==412 and etag and key==self.key:
            # Use the storage service's canonical version tag only after
            # confirming this is still the exact snapshot we operated on.
            meta=requests.get('https://vercel.com/api/blob',params={'url':key},headers={**self.auth,'x-api-version':'13'},timeout=10)
            meta.raise_for_status()
            canonical=meta.json()['etag']
            current=requests.get(self.base+key+'?cache=0',headers=self.auth,timeout=12)
            if current.status_code!=200 or current.content!=self.before:
                raise RuntimeError('Concurrent update')
            headers['x-if-match']=canonical
            r=requests.put('https://vercel.com/api/blob/',params={'pathname':key},headers=headers,data=data,timeout=20,allow_redirects=False)
        if r.status_code not in (200,201):raise RuntimeError('Storage write declined: '+str(r.status_code))

    def save(self):
        if self.test:return
        data=self.path.read_bytes()
        if len(data)>16000000:raise RuntimeError('Database capacity reached')
        if data!=self.before:self.upload(self.key,data,self.etag)
