"""Measure one local CPU process with the two Windows Energy Meter package counters."""
import ctypes as ct
from datetime import datetime
import json
import os
from pathlib import Path
import subprocess
import sys
import time

class Raw(ct.Structure):
    _fields_ = [('status',ct.c_uint32),('stamp',ct.c_uint32*2),
                ('first',ct.c_longlong),('second',ct.c_longlong),('count',ct.c_uint32)]

class Meter:
    def __init__(self):
        self.pdh = ct.WinDLL('pdh.dll')
        self.query = ct.c_void_p()
        self.check(self.pdh.PdhOpenQueryW(None, 0, ct.byref(self.query)))
        self.counters = []
        for package in ('RAPL_Package0_PKG', 'RAPL_Package64_PKG'):
            row = []
            for label in ('Energy','Time'):
                c = ct.c_void_p()
                key = f'\\Energy Meter({package})\\{label}'
                self.check(self.pdh.PdhAddEnglishCounterW(self.query,key,0,ct.byref(c)))
                row.append(c)
            self.counters.append(row)
        self.read()

    def check(self, code):
        if code:
            raise RuntimeError(hex(code & 0xffffffff))

    def value(self, counter):
        v = Raw()
        self.check(self.pdh.PdhGetRawCounterValue(counter,None,ct.byref(v)))
        if v.status not in (0,1):
            raise RuntimeError('meter unavailable')
        return v.first

    def read(self):
        self.check(self.pdh.PdhCollectQueryData(self.query))
        return [[self.value(c) for c in row] for row in self.counters]

    def close(self):
        self.pdh.PdhCloseQuery(self.query)

def stamp():
    return datetime.now().astimezone().isoformat(timespec='milliseconds')

def measure(command):
    os.environ.update(CUDA_VISIBLE_DEVICES='-1', HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1',
                      TOKENIZERS_PARALLELISM='false', OMP_NUM_THREADS='8', MKL_NUM_THREADS='8',
                      OPENBLAS_NUM_THREADS='1', PYTHONUTF8='1')
    meter = Meter()
    started = stamp()
    before = meter.read()
    start = time.perf_counter()
    process = subprocess.run(command)
    wall = time.perf_counter()-start
    after = meter.read()
    ended = stamp()
    meter.close()
    process.check_returncode()
    # EMI reports picowatt-hours and milliseconds. Package energy includes background load.
    deltas = [(b[0]-a[0])/1e9 for a,b in zip(before,after)]
    spans = [(b[1]-a[1])/1000 for a,b in zip(before,after)]
    valid = all(delta>0 for delta in deltas) and all(s>0 and abs(s-wall)<max(.4,wall*.08) for s in spans)
    energy = sum(deltas) if valid else None
    return dict(started=started,ended=ended,wallSeconds=round(wall,6),
                beforePWhMs=before,afterPWhMs=after,measuredSeconds=spans,
                packageMWh=energy,packageWatts=round(energy*3.6/(sum(spans)/2),2) if valid else None)

if __name__ == '__main__':
    out = Path(sys.argv[1])
    result = measure(sys.argv[2:])
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(result)
