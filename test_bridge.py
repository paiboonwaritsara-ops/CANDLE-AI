import unittest,time
from types import SimpleNamespace as N
from bridge import snapshot
class Fake:
    ACCOUNT_TRADE_MODE_DEMO=0
    def __init__(self):
        self.t=N(connected=True,trade_allowed=False,tradeapi_disabled=True); self.a=N(trade_allowed=False,trade_mode=0); self.tick=N(time=int(time.time()),bid=100.,ask=101.); self.reads=0
    def terminal_info(self): return self.t
    def account_info(self): return self.a
    def symbol_select(self,*a): return True
    def symbol_info_tick(self,*a): self.reads+=1; return self.tick
class Tests(unittest.TestCase):
    def test_ok(self): self.assertEqual(snapshot(Fake())['status'],'QUOTE_OK')
    def test_account(self):
        m=Fake(); m.a.trade_allowed=True; self.assertEqual(snapshot(m)['status'],'BLOCKED'); self.assertEqual(m.reads,0); self.assertEqual(snapshot(m,True)['status'],'DIAGNOSTIC')
    def test_terminal(self):
        m=Fake(); m.t.tradeapi_disabled=False; self.assertEqual(snapshot(m,True)['status'],'BLOCKED'); self.assertEqual(m.reads,0)
    def test_time(self):
        m=Fake(); m.tick.time+=7200; self.assertEqual(snapshot(m)['status'],'TIME_UNVERIFIED')
    def test_zero(self):
        m=Fake(); m.tick.bid=0; self.assertEqual(snapshot(m)['status'],'NO_VALID_TICK')
    def test_disconnect(self):
        m=Fake(); m.t.connected=False; self.assertEqual(snapshot(m)['status'],'BLOCKED')
if __name__=='__main__': unittest.main()
