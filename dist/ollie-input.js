// Raw button state becomes a one-shot ollie action on release. Physics also
// accepts semantic jump actions for deterministic replay of skating routes.
export class OllieInput {
  constructor(){this.reset();}
  reset(){this.held=false;this.crouching=false;this.holdTime=0;this.releaseGrace=0;}
  update(input,dt,canPrepare){
    if(input.crouch===undefined)return input;
    const held=!!input.crouch;
    this.releaseGrace=canPrepare ? .12 : Math.max(0,this.releaseGrace-dt);
    if(held&&canPrepare){this.crouching=true;this.holdTime=Math.min(.3,this.holdTime+dt);}
    if(!canPrepare&&this.releaseGrace<=0){this.crouching=false;this.holdTime=0;}
    const jump=this.held&&!held&&this.crouching&&(canPrepare||this.releaseGrace>0);
    const jumpStrength=this.holdTime/.3;
    if(!held){this.crouching=false;this.holdTime=0;}
    this.held=held;
    return {...input,jump,jumpStrength};
  }
}
