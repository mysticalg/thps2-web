"""Capture retail state-5 rail dispatch, admission and post-query timing.

Original scalar/vector/SDK instructions run with the existing modeled GTE.
Dispatch stops on HandleStickToRail entry. Admission uses a controlled closest
point and endpoint graph input. Timing stops before trick/bail/StartGrind work.
No scene collision, whole scheduler, animation, scoring or renderer executes.
"""
from probe_retail_grind_entry import *

class WallRailProbe(GrindProbe):
 def dispatch(self,state):
  self.graphQueries=False;self.terminals=[0x80012ab8,0x800206f0];self.w(ACTOR+0x195c,state)
  self.run(0x800206d4,S3=ACTOR)
  return self.result==0x80012ab8

def main():
 import argparse,itertools,math
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output',type=pathlib.Path,default=REPO/'tests/retail-wallride-rail-evidence.json');args=parser.parse_args()
 p=WallRailProbe();dispatch=[dict(state=s,called=p.dispatch(s)) for s in range(9)];admission=[];timers=[]
 for angle,distance,height,vertical in itertools.product([0,30,60,90,120,150,180],[0,50,67,80,100,101],[-40960,0,40960],[-60000,0,60000]):
  radians=math.radians(angle);c=dict(state=5,distance=distance,position=[0,height,0],velocity=[round(100000*math.cos(radians)),vertical,round(100000*math.sin(radians))]);admission.append(dict(input=c,after=p.admission(c)))
 for dont,same,vertical in itertools.product([0,1,2,5],[0,1,15],[-60000,0,60000]):
  c=dict(state=5,dontStick=dont,sameRail=same,velocityY=vertical);timers.append(dict(input=c,after=p.timer(c)))
 for key,value in [('held',0),('bail',1),('inhibit',1),('pending',0),('onRail',1)]:
  c=dict(state=5,**{key:value});timers.append(dict(input=c,after=p.timer(c)))
 out=dict(method=__doc__,retailExeSha256=DIGEST,routines=['0x800206d4..800206f0','0x80058264..80058510','0x80012ad0..80012bb8'],dispatch=dispatch,admission=admission,timers=timers)
 args.output.write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf-8',newline='\n');print({k:len(out[k]) for k in ['dispatch','admission','timers']})
if __name__=='__main__':main()
