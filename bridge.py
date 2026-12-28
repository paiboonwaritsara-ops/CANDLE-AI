"""Local-only MT5 reader. No trading calls, no credentials, no web server."""
import argparse, json, math, os, time
from datetime import datetime, timezone
from pathlib import Path

def utc():
    return datetime.now(timezone.utc).isoformat()

def snapshot(m, diagnostic=False):
    t, a = m.terminal_info(), m.account_info()
    if t is None or a is None:
        raise RuntimeError('Terminal/account unavailable')
    result = dict(received_utc=utc(), connected=bool(t.connected), terminal_trade=bool(t.trade_allowed), python_trade_blocked=bool(t.tradeapi_disabled), account_trade=bool(a.trade_allowed), demo= a.trade_mode == m.ACCOUNT_TRADE_MODE_DEMO)
    result['safe_terminal'] = result['connected'] and not result['terminal_trade'] and result['python_trade_blocked']
    result['account_read_only'] = not result['account_trade']
    if not result['safe_terminal'] or (not diagnostic and not result['account_read_only']):
        result['status']='BLOCKED'; return result
    if not m.symbol_select('GOLD', True):
        result['status']='SYMBOL_UNAVAILABLE'; return result
    tick=m.symbol_info_tick('GOLD')
    now=time.time()
    if tick is None or tick.time <= 0 or not all(math.isfinite(x) for x in (tick.bid,tick.ask)) or not 0 < tick.bid <= tick.ask:
        result['status']='NO_VALID_TICK'; return result
    delta=now-tick.time
    result.update(symbol='GOLD', bid=float(tick.bid), ask=float(tick.ask), raw_tick_epoch=int(tick.time), received_epoch=now, raw_age_seconds=round(delta,3))
    result['status']='TIME_UNVERIFIED' if not -2 <= delta <= 30 else 'DIAGNOSTIC' if diagnostic else 'QUOTE_OK'
    return result

def main():
    p=argparse.ArgumentParser(); p.add_argument('--diagnostic',action='store_true'); p.add_argument('--samples',type=int,default=10); args=p.parse_args()
    if not 1 <= args.samples <= 300: p.error('samples must be 1..300')
    import MetaTrader5 as m
    out=Path(os.environ.get('LOCALAPPDATA',str(Path.home())))/'CandleAI'/'MT5Bridge'; out.mkdir(parents=True,exist_ok=True)
    report=dict(version='0.3.16', diagnostic=args.diagnostic, started_utc=utc(), samples=[], training_enabled=False)
    initialized=False
    try:
        initialized=m.initialize()
        if not initialized: raise RuntimeError('MT5 initialize failed: '+str(m.last_error()))
        for i in range(args.samples):
            row=snapshot(m,args.diagnostic); report['samples'].append(row); print(json.dumps(row),flush=True)
            if row['status']=='BLOCKED' or (not args.diagnostic and row['status']!='QUOTE_OK'): break
            if i+1<args.samples: time.sleep(2)
    except KeyboardInterrupt: report['error']='Interrupted'
    except Exception as e: report['error']=str(e)
    finally:
        if initialized: m.shutdown()
        report['finished_utc']=utc(); name=out/('MT5_QA_'+str(time.time_ns())+'.json'); tmp=name.with_suffix('.tmp'); tmp.write_text(json.dumps(report,indent=2,allow_nan=False),encoding='utf-8'); tmp.replace(name); print('REPORT:',name)
    return 1 if report.get('error') or not report['samples'] or any(x['status'] not in ('QUOTE_OK','DIAGNOSTIC') for x in report['samples']) else 0

if __name__=='__main__': raise SystemExit(main())
