import os,threading
from store import Snapshot
from flask import request
from werkzeug.wrappers import Response
store=Snapshot()
os.environ.update(DATABASE_URL='sqlite:///'+str(store.path),FLASK_ENV='production',CORS_ORIGINS='https://securemail-darshan.vercel.app')
assert len(os.environ['SECRET_KEY'])>=32
from backend.app import app,db
app.config['MAX_CONTENT_LENGTH']=200000
lock=threading.Lock()
original=app.wsgi_app

@app.before_request
def guard():
    if request.path.startswith('/api/math/') and request.method=='POST':
        body=request.get_json(silent=True) or {}
        if not isinstance(body,dict) or any(len(str(v))>80 for v in body.values()):
            return {'error':'Use small example values'},400
        for key in ('p','q','e','d','n'):
            if key in body and body[key] not in ('',None) and (not str(body[key]).isdigit() or int(body[key])>100000):
                return {'error':'Example out of range'},400
    if request.method=='POST' and request.path.startswith('/api/auth/'):
        body=request.get_json(silent=True)
        if not isinstance(body,dict) or any(not isinstance(v,str) or len(v)>256 for v in body.values()):
            return {'error':'Invalid account fields'},400

def dispatch(environ,start):
    with lock:
        try:
            with app.app_context():db.engine.dispose()
            store.load()
            with app.app_context():db.create_all()
            result=Response.from_app(original,environ,buffered=True)
            result.headers['Cache-Control']='no-store'
            with app.app_context():db.engine.dispose()
            if result.status_code<400 and (environ['REQUEST_METHOD']!='GET' or environ['PATH_INFO'].startswith('/api/messages/')):
                store.save()
        except Exception as e:
            print('Storage error:',type(e).__name__,str(e)[:55] if isinstance(e,RuntimeError) else '')
            result=Response('{"error":"Storage unavailable. Refresh and retry."}',503,mimetype='application/json')
        return result(environ,start)
app.wsgi_app=dispatch
