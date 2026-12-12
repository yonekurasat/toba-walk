// Locally synthesized wind, water lapping at the seawall, soft shoes, distant gulls.
// The graph is only created after a user gesture.
export class Soundscape {
  enabled=false
  init() {
    const ac=this.ac=new AudioContext()
    const out=this.out=ac.createGain()
    out.gain.value=.42
    out.connect(ac.destination)
    const buffer=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    this.noise=buffer
    const breeze=(freq,rate,amount)=>{
      const source=ac.createBufferSource()
      const eq=ac.createBiquadFilter(), gain=ac.createGain()
      source.buffer=buffer;source.loop=true
      eq.type='lowpass';eq.frequency.value=freq;eq.Q.value=-3
      gain.gain.value=amount
      const wave=ac.createOscillator(),depth=ac.createGain()
      wave.frequency.value=rate;depth.gain.value=amount*.46
      wave.connect(depth).connect(gain.gain);wave.start()
      source.connect(eq).connect(gain).connect(out)
      source.start(0,Math.random()*3)
      return eq
    }
    breeze(235,.12,.34)
    this.surf=breeze(860,.31,.095)
    this.water=breeze(220,.47,.045)
    this.nextCall=ac.currentTime+8
    this.stride=0
  }
  async toggle() {
    if(!this.ac) this.init()
    this.enabled=!this.enabled
    if(this.enabled)await this.ac.resume()
    else await this.ac.suspend()
    return this.enabled
  }
  shoe(time,wood) {
    const ac=this.ac, n=ac.createBufferSource()
    n.buffer=this.noise
    const eq=ac.createBiquadFilter(),env=ac.createGain()
    eq.type='lowpass';eq.frequency.value=wood?430:820
    env.gain.setValueAtTime(.01,time)
    env.gain.exponentialRampToValueAtTime(.25,time+.013)
    env.gain.exponentialRampToValueAtTime(.001,time+.16)
    n.connect(eq).connect(env).connect(this.out)
    n.start(time,Math.random()*2,.17)
  }
  gull(time) {
    const ac=this.ac
    for(const dt of [0,.54]) {
      const t=time+dt, o=ac.createOscillator(), v=ac.createGain()
      o.type='triangle'
      o.frequency.setValueAtTime(920,t)
      o.frequency.exponentialRampToValueAtTime(1250,t+.082)
      o.frequency.exponentialRampToValueAtTime(685,t+.36)
      v.gain.setValueAtTime(.0001,t)
      v.gain.exponentialRampToValueAtTime(.026,t+.065)
      v.gain.exponentialRampToValueAtTime(.0001,t+.44)
      o.connect(v).connect(this.out);o.start(t);o.stop(t+.48)
    }
  }
  tick(walk,dt) {
    if(!this.enabled)return
    const [x,z]=walk.pos, t=this.ac.currentTime
    this.surf.frequency.setTargetAtTime(x>140?930:245,t,.35)
    this.water.frequency.setTargetAtTime(180+3400*Math.max(0,1-Math.hypot(x-147.6,z+9)/32),t,.31)
    this.stride+=dt*Math.min(walk.speed,4.4)
    if(this.stride>1.08) {
      this.shoe(t,walk.here.i===2)
      this.stride=0
    }
    if(t>this.nextCall){
      if(x>135)this.gull(t)
      this.nextCall=t+17+Math.random()*17
    }
  }
}
