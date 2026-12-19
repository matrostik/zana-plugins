function nn(){let e=globalThis.__ZCC_PLUGIN_HOST__;if(!e)throw new Error("plugin host is not available");return e}function pe(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function Be(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}async function on(e,t,n){return nn().callRpc(e,t,n)}async function bt(e,t){return nn().setSettings(e,t)}function rn(e){return{__zccPluginApp:!0,setup:e}}function ke(){return pe().useRpc?.()??Be("useRpc")}function vt(e,t){pe().useRealtime?.(e,t)}function ht(){return pe().useSettings?.()??{values:void 0,isLoading:!0}}function yt(){return pe().useZccContext?.()??{projectId:null,threadId:null}}function xt(){return pe().useZccNavigate?.()??Be("useZccNavigate")}function Ne(){return pe().useComposer?.()??Be("useComposer")}function St(){return pe().useComposerView?.()??Be("useComposerView")}var wt="zcc:draft-studio:switch-studio-tab",ze=null;function It(e){if(ze=e,typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent(wt,{detail:{tab:e}}))}catch{}}function sn(){let e=ze;return ze=null,e}function an(e){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=n=>{let o=n.detail;(o?.tab==="studio"||o?.tab==="history")&&(ze=null,e(o.tab))};return window.addEventListener(wt,t),()=>window.removeEventListener(wt,t)}function Tt(e,t){if(typeof e=="boolean")return e;if(typeof e=="string"){let n=e.trim().toLowerCase();if(n==="true")return!0;if(n==="false")return!1}return t}function dn(e){let t=e??{};if((t.legacyMicScope==="main"||t.legacyMicScope==="projects")&&t.micVisibility===void 0&&(t.composerMicEnabled===void 0||Tt(t.composerMicEnabled,!0)===!0))return t.legacyMicScope;if(t.composerMicEnabled!==void 0||typeof t.micVisibility!="string")return;let n=t.micVisibility.trim().toLowerCase();if(n==="off"||n==="false")return"off";if(n==="main"||n==="projects"||n==="both")return n;if(n==="true")return"both"}function $o(e){let t=e??{};if(t.composerMicEnabled!==void 0)return Tt(t.composerMicEnabled,!0);let n=dn(t);return n!=="off"}function ln(e,t){return e.composerMicEnabled?e.legacyMicScope==="main"?!t:e.legacyMicScope==="projects"?t:e.legacyMicScope!=="off":!1}function Rt(e){let t=e??{},n=dn(t),o={showInProjects:Tt(t.showInProjects,!0),composerMicEnabled:$o(t)};return(n==="main"||n==="projects")&&(o.legacyMicScope=n),o}var Go=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/mp4"];var K=class extends Error{code;constructor(t,n){super(n),this.name="RecordingError",this.code=t}};function Yo(e){return Go.find(t=>e(t))??null}var Wo="audio/webm";function cn(){return{getUserMedia:e=>navigator.mediaDevices.getUserMedia(e),createRecorder:(e,t)=>new MediaRecorder(e,t?{mimeType:t}:void 0),isTypeSupported:e=>typeof MediaRecorder<"u"&&MediaRecorder.isTypeSupported(e)}}async function Ko(e,t){let n=t&&t!=="default"?t:void 0,o=n?{audio:{deviceId:{exact:n}}}:{audio:!0};try{return await e.getUserMedia(o)}catch(r){let a=r instanceof Error?r.name:"";if(a==="NotAllowedError"||a==="SecurityError")throw new K("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.");if(n&&(a==="OverconstrainedError"||a==="NotFoundError"))try{return await e.getUserMedia({audio:!0})}catch(d){let s=d instanceof Error?d.name:"";if(s==="NotAllowedError"||s==="SecurityError")throw new K("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.")}throw new K("MIC_UNAVAILABLE","No microphone is available. Connect one and try again.")}}function Et(e){return new Promise((t,n)=>{let o=new FileReader;o.onload=()=>{let r=typeof o.result=="string"?o.result:"";t(r.slice(r.indexOf(",")+1))},o.onerror=()=>n(new K("RECORDING_FAILED","The recording could not be read.")),o.readAsDataURL(e)})}async function qo(e,t){let n=new Blob(e,{type:t});return{base64:await Et(n),mimeType:n.type||t}}function Zo(e,t){if(!(e>0&&Number.isFinite(e)))return()=>{};let n=setTimeout(t,e);return()=>clearTimeout(n)}var Xo="That recording is too large to transcribe. Keep dictation shorter and try again.";function Jo(e,t){let n=Math.max(t,e),o=[],r=0,a=!1;return{chunks:o,get overflowed(){return a},add(d){return d.size===0||a?"ignored":r+d.size>n?(a=!0,"overflow"):(o.push(d),r+=d.size,r>=e?"limit-reached":"accepted")}}}function Qo(e,t){let n=new Promise((o,r)=>{e.onstop=()=>o(),e.onerror=()=>{let a=new K("RECORDING_FAILED","Recording stopped unexpectedly. Try again.");t(a),r(a)}});return n.catch(()=>{}),n}function er(e,t,n,o){let r=Qo(e,o);return e.ondataavailable=a=>{let d=t.add(a.data);(d==="limit-reached"||d==="overflow")&&n()},e.start(1e3),r}async function tr(e,t,n,o){try{await e}finally{t()}if(n.overflowed)throw new K("RECORDING_FAILED",Xo);return qo(n.chunks,o)}function nr(e){let t=()=>{};return{stopRecorder(){t(),e.state!=="inactive"&&e.stop()},armTimer(n,o){t=Zo(n,o)}}}function or(e,t){let n=null;return{attach(o){n=o},detach(){n=null},autoStop(){e();let o=n?.onAutoStop;n&&(n.onAutoStop=void 0),o?.()},fail(o){e(),t();let r=n?.onError;n=null,r?.(o)}}}function rr(e,t,n,o){let r=Jo(o.maxBytes??9437184,o.hardMaxBytes??10485760),{stopRecorder:a,armTimer:d}=nr(e),s=or(a,t);d(o.maxDurationMs??12e4,s.autoStop);let l=er(e,r,s.autoStop,s.fail),c={onError:o.onError,onAutoStop:o.onAutoStop,async stop(){a();try{return await tr(l,t,r,e.mimeType||n)}finally{s.detach()}},cancel(){a(),t(),s.detach()}};return s.attach(c),c}var me=e=>ir(cn(),e);async function ir(e=cn(),t={}){let n=await Ko(e,t.deviceId),o=sr(n),r=n.getTracks(),a,d=()=>{for(let s of r)a&&s.removeEventListener?.("ended",a);o?.close(),r.forEach(s=>s.stop())};try{let s=Yo(e.isTypeSupported)??Wo,l=e.createRecorder(n,s),c=rr(l,d,s,t);return c.getAudioLevel=()=>o?.level()??null,a=()=>{let p=c.onError;c.cancel(),p?.(new K("MIC_UNAVAILABLE","Microphone disconnected. Check your device and try again."))},r.forEach(p=>p.addEventListener?.("ended",a)),c}catch(s){throw d(),s instanceof K?s:new K("RECORDING_FAILED",s instanceof Error?s.message:"The recording could not be started.")}}function sr(e){let t;try{t=new AudioContext;let n=t.createMediaStreamSource(e),o=t.createAnalyser();o.fftSize=256,n.connect(o);let r=new Uint8Array(o.fftSize),a=t,d=!1;return{level(){if(a.state&&a.state!=="running")return null;o.getByteTimeDomainData(r);let s=r.reduce((l,c)=>l+((c-128)/128)**2,0)/r.length;return Math.min(1,Math.sqrt(s)*5)},close(){d||(d=!0,n.disconnect(),a.close().catch(s=>console.error("Draft Studio audio meter cleanup failed",s)))}}}catch(n){return t&&t.close().catch(o=>console.error("Draft Studio audio meter cleanup failed",o)),console.warn("Draft Studio audio meter unavailable",n),null}}var M=globalThis.__ZCC_HOST_REACT__;var Js=M.Children,Qs=M.Component,ea=M.Fragment,ta=M.StrictMode,na=M.Suspense,oa=M.cloneElement,ra=M.createContext,ia=M.createElement,sa=M.createRef,aa=M.forwardRef,da=M.isValidElement,la=M.lazy,ca=M.memo,ua=M.startTransition,h=M.useCallback,pa=M.useContext,ma=M.useDebugValue,fa=M.useDeferredValue,R=M.useEffect,ga=M.useId,ba=M.useImperativeHandle,va=M.useInsertionEffect,ha=M.useLayoutEffect,N=M.useMemo,un=M.useReducer,x=M.useRef,g=M.useState,ya=M.useSyncExternalStore,xa=M.useTransition,Sa=M.version;var U="default";function ar(e){if(typeof e!="string")return U;let t=e.trim().slice(0,256);return!t||t===U?U:t}function dr(e){return typeof e!="string"?"":e.trim().slice(0,200)}function lr(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function cr(e){let t=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;return Number.isFinite(t)?Math.round(Math.min(100,Math.max(0,t))):75}function re(e){let t=e??{},n=ar(t.micDeviceId);return{micDeviceId:n,micLabel:n===U?"":dr(t.micLabel),soundCuesEnabled:lr(t.soundCuesEnabled),soundCuesVolume:cr(t.soundCuesVolume)}}var $e="draftStudio.transcribe",fe="draftStudio.status",pn="draftStudio.rephrase",mn="draftStudio.availableModels",ge="draftStudio.settings.get",ie="draftStudio.settings.update",fn="draftStudio.history.list",gn="draftStudio.history.star",bn="draftStudio.history.delete",Ge="draftStudio.history.clear",vn="draftStudio.history.projects",Ye="draftStudio:settingsChanged",We="draftStudio:modelsUpdated",hn="draftStudio:historyChanged",Z={state:"draftStudio.localWhisper.state",installRuntime:"draftStudio.localWhisper.installRuntime",cancelRuntimeInstall:"draftStudio.localWhisper.cancelRuntimeInstall",downloadModel:"draftStudio.localWhisper.downloadModel",cancelModelDownload:"draftStudio.localWhisper.cancelModelDownload",removeModel:"draftStudio.localWhisper.removeModel",selectModel:"draftStudio.localWhisper.selectModel",start:"draftStudio.localWhisper.start",stop:"draftStudio.localWhisper.stop"};var yn=["standard","grammar","casual","conversational","formal","technical","custom"];var Ke="general",se={general:"General",coding:"Coding / Agent",structured:"Structured (XML)",concise:"Concise"},T={improve:"improve",executive:"executive",spec:"spec",prompt:"prompt",custom:"custom",translate:"translate"},Ie=new Set(Object.values(T)),Ta=new Set([T.spec,T.prompt]);function qe(e){if(Array.isArray(e?.availableSttProviders)){let n=new Set(e.availableSttProviders.filter(o=>typeof o=="string"&&o.length>0));return n.add("system"),Array.from(n)}let t=["system"];return typeof e?.sttProvider=="string"&&e.sttProvider.length>0&&e.sttProvider!=="system"&&e.sttKeyConfigured===!0&&t.push(e.sttProvider),t}var ae="draft-studio",Ze="draft-studio",Te="history";function be(e,t){let n=t.trim();return n?e?/\s$/.test(e)?`${e}${n}`:`${e} ${n}`:n:e}var xn="zcc:draft-studio:audio-prefs:v1";function Ct(){try{if(typeof localStorage>"u")return null;let e=localStorage.getItem(xn);if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"||Array.isArray(t)?null:re(t)}catch{return null}}function ve(){return Ct()??re({})}function he(e){let t=re(e);try{typeof localStorage<"u"&&localStorage.setItem(xn,JSON.stringify({micDeviceId:t.micDeviceId,micLabel:t.micDeviceId===U?"":t.micLabel,soundCuesEnabled:String(t.soundCuesEnabled),soundCuesVolume:String(t.soundCuesVolume)}))}catch{}return t}var ur="No speech detected.",Pt={phase:"idle",notice:null,error:null};function Sn(e,t){switch(t.type){case"START":return e.phase==="idle"||e.phase==="error"?{phase:"starting",notice:null,error:null}:e;case"STARTED":return e.phase==="starting"?{...e,phase:"recording"}:e;case"STOP":return e.phase==="recording"||e.phase==="starting"?{phase:"processing",notice:null,error:null}:e;case"CANCEL":return e.phase==="recording"||e.phase==="starting"?{...Pt}:e;case"SUCCESS":case"NO_SPEECH":return e.phase!=="processing"?e:{phase:"idle",notice:t.type==="NO_SPEECH"?ur:t.notice,error:null};case"CLEAR_NOTICE":return e.notice?{...e,notice:null}:e;case"FAILURE":return{phase:"error",notice:null,error:t.message}}}var Re="draft-studio";function pr(e){return Re}function mr(){try{let e=on;return typeof e=="function"?e:void 0}catch{return}}function fr(){try{return typeof ht=="function"?ht():null}catch{return null}}function Ee(){try{return typeof St=="function"?St():null}catch{return null}}function Ce(){try{return typeof yt=="function"?yt():null}catch{return null}}function Xe(){try{return typeof xt=="function"?xt():null}catch{return null}}function wn(){try{return typeof Ne=="function"?Ne():null}catch{return null}}function gr(){try{return typeof ke=="function"?ke():null}catch{return null}}function In(e){let t=gr(),n=x(t);n.current=t;let o=x(e);return o.current=e,N(()=>({async call(r,a){let d=mr(),s=a!==void 0,l=async()=>{if(!d)throw new Error("Draft Studio RPC is unavailable in this environment.");return s?await d(Re,r,a):await d(Re,r)};if(o.current&&o.current!==Re&&d)return l();let c=n.current;if(c)try{return s?await c.call(r,a):await c.call(r)}catch(p){if(d&&p instanceof Error&&/unknown rpc/i.test(p.message))return l();throw p}return l()}}),[])}function de(e,t){try{typeof vt=="function"&&vt(e,t)}catch{}}function Pe(){let t=fr()?.values,n=Rt(t),[o,r]=g(null);return R(()=>{r(null)},[n.showInProjects,n.composerMicEnabled,n.legacyMicScope]),de(Ye,a=>{a&&typeof a=="object"&&r(Rt(a))}),o??n}async function Je(e,t){if(typeof bt!="function")throw new Error("Plugin settings API is unavailable in this environment.");await bt(pr(e),t)}var br={start:[{frequency:523.25,offsetSec:0,durationSec:.11,type:"sine",peakFactor:.9},{frequency:659.25,offsetSec:.075,durationSec:.14,type:"sine",peakFactor:1}],stop:[{frequency:493.88,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85}],complete:[{frequency:659.25,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85},{frequency:783.99,offsetSec:.075,durationSec:.16,type:"sine",peakFactor:1}],error:[{frequency:329.63,offsetSec:0,durationSec:.12,type:"triangle",peakFactor:.9},{frequency:246.94,offsetSec:.095,durationSec:.16,type:"triangle",peakFactor:.9}]},Qe=null;function vr(){if(typeof window>"u")return null;let e=window.AudioContext??window.webkitAudioContext;return e?((!Qe||Qe.state==="closed")&&(Qe=new e),Qe):null}function Tn(e,t,n){let o=e.currentTime,r=br[t],a=null,d=0;for(let s of r){let l=e.createOscillator(),c=e.createGain(),p=o+s.offsetSec,m=p+s.durationSec,f=s.offsetSec+s.durationSec+.02,b=n*(s.peakFactor??1);f>=d&&(d=f,a=l),l.type=s.type??"sine",l.frequency.setValueAtTime(s.frequency,p),c.gain.setValueAtTime(1e-4,p),c.gain.exponentialRampToValueAtTime(Math.max(2e-4,b),p+.015),c.gain.exponentialRampToValueAtTime(1e-4,m),l.connect(c),c.connect(e.destination),l.start(p),l.stop(m+.02)}return{finalOsc:a,totalDurationSec:d}}function Rn(e,t){let n=Math.ceil(t*1e3)+40;return new Promise(o=>{let r=!1,a=null,d=()=>{r||(r=!0,a!==null&&clearTimeout(a),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("ended",d),o())};if(e&&typeof e.addEventListener=="function")e.addEventListener("ended",d,{once:!0});else if(e&&"onended"in e){let s=e.onended;e.onended=function(l){typeof s=="function"&&s.call(this,l),d()}}a=setTimeout(d,n)})}async function hr(e){if(e.state!=="suspended")return e.state==="running";let t=null;try{return await Promise.race([e.resume(),new Promise(n=>{t=setTimeout(n,750)})]),e.state!=="suspended"}catch{return!1}finally{t!==null&&clearTimeout(t)}}function z(e,t){if(!t.enabled)return null;let n=Math.min(100,Math.max(0,t.volume));if(!Number.isFinite(n)||n<=0)return null;try{let o=vr();if(!o)return null;let r=n/100*.2;if(o.state==="suspended")return(async()=>{if(!await hr(o))return;let{finalOsc:l,totalDurationSec:c}=Tn(o,e,r);await Rn(l,c)})().catch(()=>{});let{finalOsc:a,totalDurationSec:d}=Tn(o,e,r);return Rn(a,d)}catch{return null}}var At=16e3,En=44,Le=2,yr="This recording couldn't be prepared for Local Whisper. Try again.",xr=async(e,t)=>{let o=await new OfflineAudioContext(1,1,t).decodeAudioData(e),r=Array.from({length:o.numberOfChannels},(a,d)=>o.getChannelData(d));return{sampleRate:o.sampleRate,channels:r}};function Sr(e){if(e.length===0)return new Float32Array(0);if(e.length===1)return e[0];let t=Math.min(...e.map(o=>o.length)),n=new Float32Array(t);for(let o=0;o<t;o+=1){let r=0;for(let a of e)r+=a[o];n[o]=r/e.length}return n}function wr(e,t){let n=e.length*Le,o=new Uint8Array(En+n),r=new DataView(o.buffer),a=(d,s)=>{for(let l=0;l<s.length;l+=1)r.setUint8(d+l,s.charCodeAt(l))};a(0,"RIFF"),r.setUint32(4,36+n,!0),a(8,"WAVE"),a(12,"fmt "),r.setUint32(16,16,!0),r.setUint16(20,1,!0),r.setUint16(22,1,!0),r.setUint32(24,t,!0),r.setUint32(28,t*Le,!0),r.setUint16(32,Le,!0),r.setUint16(34,8*Le,!0),a(36,"data"),r.setUint32(40,n,!0);for(let d=0;d<e.length;d+=1){let s=Math.max(-1,Math.min(1,e[d]));r.setInt16(En+d*Le,s<0?s*32768:s*32767,!0)}return o}function Ir(e){let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o+=1)n[o]=t.charCodeAt(o);return n.buffer}async function Tr(e,t=xr){let n;try{let o=await t(Ir(e.base64),At);if(o.sampleRate!==At)throw new Error("decoder ignored the requested sample rate");n=wr(Sr(o.channels),At)}catch{throw new K("RECORDING_FAILED",yr)}return{base64:await Et(new Blob([n],{type:"audio/wav"})),mimeType:"audio/wav"}}async function et(e,t,n=Tr){return(await e.call(fe).catch(()=>null))?.audioFormat==="wav"?n(t):t}var Rr="Draft Studio returned an unexpected response. Try again.",Er="Dictation failed. Try again.",Cr=4e3;function Pr(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function Ar(e){return typeof e=="object"&&e!==null&&!("ok"in e&&"status"in e)}function _e(e,t){if(e==null)return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0};if(e==="global"||typeof e=="object"&&e.kind==="global"){let n=typeof e=="object"?e:null;return{projectId:n?.projectId||void 0,threadId:n?.threadId||void 0}}if(typeof e=="object"){let n="projectId"in e&&e.projectId!==void 0,o="threadId"in e&&e.threadId!==void 0;return{projectId:(n?e.projectId:t?.projectId)||void 0,threadId:(o?e.threadId:t?.threadId)||void 0}}return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0}}async function Dr(e,t,n){let o=await et(e,t),r=await e.call($e,{audio:o.base64,mimeType:o.mimeType,source:"composer",...n.projectId?{projectId:n.projectId}:{},...n.threadId?{threadId:n.threadId}:{},...typeof n.audioDurationMs=="number"?{audioDurationMs:n.audioDurationMs}:{}});if(!Pr(r))throw new Error(Rr);return r}function Cn(e){return e instanceof Error&&e.message?e.message:Er}function Ae(e){return{enabled:e.soundCuesEnabled,volume:e.soundCuesVolume}}function Mr(e,t,n,o=ve()){if(!e.ok){z("error",Ae(o)),n({type:"FAILURE",message:e.message});return}if(e.status==="no-speech"){n({type:"NO_SPEECH"});return}z("complete",Ae(o)),t.updateText(a=>be(a,e.text)),t.focus();let r=e.refineNotice?`Inserted the raw transcript. ${e.refineNotice.message}`:"Added to draft.";n({type:"SUCCESS",notice:r})}function kr(e,t,n,o){return t()?(e.onError=r=>{t()&&o(r)},e.onAutoStop=()=>{t()&&n()},e):(e.cancel(),null)}function Nr(e,t,n,o,r,a){let d=s=>{z("error",Ae(a())),r({type:"FAILURE",message:Cn(s)})};return e.then(s=>{if(!s)return null;let l=kr(s,n,o,c=>{t.current=null,d(c)});return l&&(t.current=l),l},s=>(n()&&d(s),null))}function Lr(e,t,n){let o=x(null),r=x(null),a=x(0),d=x(!0),s=h(()=>{a.current++,r.current=null,o.current&&(o.current.cancel(),o.current=null),t({type:"CANCEL"})},[t]);R(()=>(d.current=!0,()=>{d.current=!1,s()}),[s]);let l=h(async()=>{let f=r.current?await r.current:o.current;return o.current=null,f},[]),c=h(async(f,b)=>{let w=++a.current,v=()=>d.current&&a.current===w,S=z("start",Ae(b)),y=Nr((async()=>S&&(await S,!v())?null:await(b.micDeviceId!==U?e({deviceId:b.micDeviceId}):e()))(),o,v,f,t,n);r.current=y,await y&&v()&&t({type:"STARTED"}),r.current===y&&(r.current=null)},[t,n,e]),p=h(()=>d.current,[]),m=h(()=>o.current?.getAudioLevel?.()??null,[]);return{start:c,takeSession:l,cancel:s,isMounted:p,getAudioLevel:m}}function Pn({startSession:e=me,noticeDurationMs:t=Cr}={}){let n=Ne(),o=Ee(),r=Ce(),a=ke(),d=x(a);d.current=a;let[s,l]=un(Sn,Pt),c=x(s.phase);c.current=s.phase;let p=x(null),m=x(ve()),f=x(null),b=h(()=>m.current,[]),{start:w,takeSession:v,cancel:S,isMounted:I,getAudioLevel:y}=Lr(e,l,b),[P,A]=g(null),[E,D]=g(0),[L,$]=g(!1),W=x({});W.current=_e(o?.scope,r),R(()=>{let _=!0;return d.current.call(ge).then(Y=>{if(!_||!Ar(Y))return;let C=he(Y);p.current=C,(c.current==="idle"||c.current==="error")&&(m.current=C)}).catch(()=>{}),()=>{_=!1}},[]),R(()=>{if(s.phase!=="recording"){A(null),D(0);return}let _=Date.now();f.current=_;let Y=()=>{A(y()),D(Math.floor((Date.now()-_)/1e3))};Y();let C=setInterval(Y,100);return()=>clearInterval(C)},[y,s.phase]),R(()=>{if(!s.notice)return;let _=setTimeout(()=>{l({type:"CLEAR_NOTICE"})},t);return()=>clearTimeout(_)},[t,s.notice]);let k=h(()=>{l({type:"CLEAR_NOTICE"})},[]),B=h(async()=>{let _=m.current,Y=f.current;f.current=null;let C=Y!==null?Math.max(0,Date.now()-Y):void 0;l({type:"STOP"});let H=await v();if(!(!I()||!H))try{let oe=await H.stop();if(!I())return;z("stop",Ae(_));let xe=await Dr(a,oe,{...W.current,audioDurationMs:C});if(!I())return;Mr(xe,n,l,_)}catch(oe){if(!I())return;z("error",Ae(_)),l({type:"FAILURE",message:Cn(oe)})}},[n,I,a,v]),G=h(async()=>{let _=Ct()??p.current??re({});m.current=_,$(!1),l({type:"START"}),await w(()=>{$(!0),B()},_)},[B,w]),J=h(()=>{s.phase==="recording"||s.phase==="starting"?B():s.phase!=="processing"&&G()},[G,B,s.phase]);return{phase:s.phase,error:s.error,notice:s.notice,level:P,seconds:E,autoStopped:L,onClick:J,cancel:S,clearNotice:k,beginDictation:G,finishDictation:B}}var Dt=`/* Base Container */
.ds-mic {
  display: inline-flex;
  align-items: center;
  height: 36px;
  box-sizing: border-box;
  vertical-align: middle;
  background: transparent;
  border: none;
  user-select: none;
  position: relative;
}

.ds-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Base button reset */
.ds-mic-button {
  box-sizing: border-box;
  font: inherit;
}

.ds-mic-button:focus-visible {
  outline: 2px solid var(--focus-ring, #4a90e2);
  outline-offset: 2px;
}

.ds-mic-button:disabled {
  opacity: 0.6;
  cursor: progress;
}

/* Dictation Pill Container: shared morphing capsule across all phases */
.ds-dictation-pill {
  display: inline-flex;
  align-items: center;
  height: 36px;
  border-radius: 9999px;
  background: var(--ds-pill-bg, #181920);
  border: 1px solid var(--ds-pill-border, rgba(239, 68, 68, 0.35));
  transition: width 0.28s cubic-bezier(0.16, 1, 0.3, 1),
              border-color 0.25s ease,
              box-shadow 0.25s ease,
              background 0.25s ease,
              padding 0.25s cubic-bezier(0.16, 1, 0.3, 1),
              transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
  box-sizing: border-box;
}

/* 1. Idle: Oval Capsule Pill with Signature Crimson Border containing only the mic icon */
.ds-mic.ds-phase-idle {
  width: 58px;
  height: 36px;
  border-radius: 9999px;
  background: var(--ds-pill-bg, #181920);
  border: 1px solid rgba(239, 68, 68, 0.35);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.12);
  padding: 0;
  justify-content: center;
  cursor: pointer;
}

.ds-mic.ds-phase-idle:hover {
  background: #20222c;
  border-color: rgba(239, 68, 68, 0.75);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.28);
  transform: scale(1.04);
}

.ds-mic.ds-phase-idle:active {
  transform: scale(0.97);
}

.ds-mic.ds-phase-idle .ds-idle-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background: transparent;
  border: none;
  box-shadow: none;
  color: var(--text-secondary, #cbd5e1);
  cursor: pointer;
  padding: 0;
  transition: color 0.15s ease;
}

.ds-mic.ds-phase-idle:hover .ds-idle-icon {
  color: #ffffff;
}

/* 2. Starting Oval: extends smoothly */
.ds-mic.ds-phase-starting {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(234, 179, 8, 0.45);
  box-shadow: 0 0 14px rgba(234, 179, 8, 0.15);
  padding: 0 4px 0 10px;
  gap: 10px;
}

/* 3. Recording / Listening Oval: extends with red glow */
.ds-mic.ds-phase-recording {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(239, 68, 68, 0.45);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.18), 0 4px 16px rgba(0, 0, 0, 0.4);
  padding: 0 4px 0 10px;
  gap: 10px;
}

/* 4. Processing Oval */
.ds-mic.ds-phase-processing {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(56, 189, 248, 0.4);
  box-shadow: 0 0 14px rgba(56, 189, 248, 0.15);
  padding: 0 6px 0 10px;
  gap: 10px;
}

/* 5. Notice Oval: same control showing completion */
.ds-mic.ds-has-notice {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(34, 197, 94, 0.45);
  box-shadow: 0 0 16px rgba(34, 197, 94, 0.15);
  padding: 0 14px 0 12px;
  gap: 8px;
  cursor: pointer;
}

.ds-mic.ds-has-notice:hover {
  border-color: rgba(34, 197, 94, 0.75);
  background: rgba(34, 197, 94, 0.08);
}

.ds-notice-content {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  animation: ds-notice-enter 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.ds-notice-check {
  color: #4ade80;
  font-weight: 700;
  font-size: 13px;
}

@keyframes ds-notice-enter {
  from { opacity: 0; transform: scale(0.96) translateX(-3px); }
  to { opacity: 1; transform: scale(1) translateX(0); }
}

/* Flex ordering for active pill children */
.ds-mic-active .ds-pill-timer-badge {
  order: 1;
}

.ds-mic-active .ds-pill-center {
  order: 2;
}

.ds-mic-active .ds-mic-button.ds-pill-btn-stop {
  order: 3;
}

.ds-mic-active .ds-pill-btn-cancel {
  order: 4;
}

/* Timer Badge */
.ds-pill-timer-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 9999px;
  padding: 2px 8px 2px 6px;
}

.ds-pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--danger-color, #ef4444);
  box-shadow: 0 0 8px var(--danger-color, #ef4444);
  animation: ds-pulse-dot 1.4s ease-in-out infinite;
}

.ds-pill-dot-starting {
  background: #eab308;
  box-shadow: 0 0 8px #eab308;
}

@keyframes ds-pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.85); }
}

.ds-pill-timer-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
  letter-spacing: 0.02em;
}

/* Center area */
.ds-pill-center {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.ds-pill-waveform {
  display: inline-flex;
  align-items: center;
  gap: 2.5px;
  height: 16px;
}

.ds-pill-waveform-bar {
  width: 3px;
  background: #38bdf8;
  border-radius: 9999px;
  box-shadow: 0 0 6px rgba(56, 189, 248, 0.4);
  transition: height 0.08s ease;
  min-height: 3px;
  height: 5px;
}

.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(1) { animation: ds-wave 0.8s ease-in-out infinite alternate; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(2) { animation: ds-wave 0.6s ease-in-out infinite alternate 0.15s; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(3) { animation: ds-wave 0.7s ease-in-out infinite alternate 0.3s; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(4) { animation: ds-wave 0.5s ease-in-out infinite alternate 0.2s; }
.ds-pill-waveform.animated .ds-pill-waveform-bar:nth-child(5) { animation: ds-wave 0.9s ease-in-out infinite alternate 0.05s; }

@keyframes ds-wave {
  0% { height: 4px; }
  100% { height: 14px; }
}

.ds-pill-status {
  font-size: 13px;
  font-weight: 500;
  color: #e2e8f0;
  white-space: nowrap;
}

.ds-mic-quiet-warning {
  font-size: 11px;
  color: #fbbf24;
}

/* Stop button inside active pill */
.ds-mic-button.ds-pill-btn-stop {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(239, 68, 68, 0.22);
  border: 1px solid rgba(239, 68, 68, 0.55);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #f87171;
  padding: 0;
  transition: all 0.15s ease;
}

.ds-mic-button.ds-pill-btn-stop:hover {
  background: rgba(239, 68, 68, 0.38);
  border-color: rgba(239, 68, 68, 0.8);
  color: #ffffff;
  transform: scale(1.05);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.4);
}

/* Cancel button inside active pill */
.ds-pill-btn-cancel {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.06);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #94a3b8;
  padding: 0;
  transition: all 0.15s ease;
}

.ds-pill-btn-cancel:hover {
  background: rgba(255, 255, 255, 0.16);
  color: #f1f5f9;
  transform: scale(1.05);
}

/* Spinner */
.ds-mic-spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: ds-spin 0.8s linear infinite;
  vertical-align: middle;
}

@keyframes ds-spin {
  to { transform: rotate(360deg); }
}

/* Error styles */
.ds-mic.ds-phase-error {
  width: auto;
  border-radius: 9999px;
  border-color: rgba(239, 68, 68, 0.7);
  box-shadow: 0 0 16px rgba(239, 68, 68, 0.25);
  padding: 0 10px;
}

.ds-mic-error {
  color: var(--danger-color, #ef4444);
}

@media (prefers-reduced-motion: reduce) {
  .ds-pill-waveform.animated .ds-pill-waveform-bar { animation: none; height: 8px; }
  .ds-pill-waveform-bar { transition: none; }
  .ds-mic-spinner { animation: none; }
}


/* ==========================================================================
   Draft Studio - Zana Native Vertical Stack (Input Top, Output Bottom)
   ========================================================================== */

:root {
  --ds-bg-base: var(--bg-base, #1e1e1e);
  --ds-bg-panel: var(--bg-panel, #252526);
  --ds-bg-header: var(--bg-header, #202021);
  --ds-bg-subtle: rgba(255, 255, 255, 0.04);
  --ds-bg-hover: var(--bg-hover, rgba(255, 255, 255, 0.06));
  --ds-bg-active: rgba(255, 255, 255, 0.1);
  --ds-border: var(--border, rgba(255, 255, 255, 0.08));
  --ds-border-strong: var(--border-strong, rgba(255, 255, 255, 0.16));
  --ds-text: var(--text-primary, #e6edf3);
  --ds-text-muted: var(--text-muted, #8a8a8a);
  --ds-accent: var(--accent, #007acc);
  --ds-accent-hover: #0098ff;
  --ds-danger: var(--danger, #e5534b);
  --ds-warn: #d29922;
  --ds-success: var(--success, #3fb950);
  --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
  --ds-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
}

.ds-root {
  display: flex !important;
  flex-direction: column !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  background: var(--ds-bg-base) !important;
  color: var(--ds-text) !important;
  font-family: var(--ds-font) !important;
  font-size: 13px !important;
  overflow: hidden !important;
  position: relative !important;
  box-sizing: border-box !important;
}

.ds-root *, .ds-root *::before, .ds-root *::after {
  box-sizing: border-box !important;
}

/* \u2500\u2500\u2500 Top Studio Toolbar \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-toolbar {
  height: 40px !important;
  background: var(--ds-bg-header) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  padding: 0 14px !important;
  gap: 12px !important;
  flex-shrink: 0 !important;
  z-index: 10 !important;
}

.ds-brand {
  font-size: 13px !important;
  font-weight: 600 !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  color: var(--ds-text) !important;
}

.ds-brand-badge {
  font-size: 11px !important;
  background: var(--ds-bg-subtle) !important;
  border: 1px solid var(--ds-border) !important;
  padding: 1px 6px !important;
  border-radius: 4px !important;
  color: var(--ds-text-muted) !important;
}

.ds-spacer {
  flex: 1 !important;
}

/* \u2500\u2500\u2500 Zana Native Button Styles \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-btn {
  appearance: none !important;
  border: 1px solid var(--ds-border-strong) !important;
  background: var(--ds-bg-panel) !important;
  color: var(--ds-text) !important;
  border-radius: 4px !important;
  padding: 4px 10px !important;
  font-size: 12px !important;
  font-weight: 500 !important;
  cursor: pointer !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  height: 28px !important;
  font-family: inherit !important;
  transition: all 0.12s ease !important;
  white-space: nowrap !important;
}

.ds-btn:hover:not(:disabled) {
  background: var(--ds-bg-hover) !important;
  border-color: var(--ds-text-muted) !important;
}

.ds-btn:disabled {
  opacity: 0.45 !important;
  cursor: default !important;
}

.ds-btn-primary {
  background: var(--ds-accent) !important;
  border-color: var(--ds-accent) !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.ds-btn-primary:hover:not(:disabled) {
  background: var(--ds-accent-hover) !important;
  border-color: var(--ds-accent-hover) !important;
}

.ds-btn-success {
  background: #238636 !important;
  border-color: rgba(255, 255, 255, 0.2) !important;
  color: #ffffff !important;
  font-weight: 600 !important;
}

.ds-btn-success:hover:not(:disabled) {
  background: #2ea043 !important;
}

.ds-btn-danger {
  background: rgba(229, 83, 75, 0.15) !important;
  border-color: var(--ds-danger) !important;
  color: #fca5a5 !important;
}

.ds-btn-danger:hover:not(:disabled) {
  background: rgba(229, 83, 75, 0.25) !important;
}

.ds-btn-sm {
  height: 24px !important;
  padding: 2px 8px !important;
  font-size: 11px !important;
}

/* \u2500\u2500\u2500 Main Workspace Layout \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-workspace {
  flex: 1 !important;
  display: flex !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* \u2500\u2500\u2500 Left Sidebar: Audio & Refinement Config \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-sidebar {
  width: 290px !important;
  background: var(--ds-bg-panel) !important;
  border-right: 1px solid var(--ds-border) !important;
  display: flex !important;
  flex-direction: column !important;
  overflow-y: auto !important;
  flex-shrink: 0 !important;
}

.ds-section {
  padding: 12px 14px !important;
  border-bottom: 1px solid var(--ds-border) !important;
}

.ds-section-title {
  font-size: 11px !important;
  font-weight: 600 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.05em !important;
  color: var(--ds-text-muted) !important;
  margin-bottom: 8px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}

/* Model Select Dropdown */
.ds-select {
  appearance: none !important;
  -webkit-appearance: none !important;
  width: 100% !important;
  height: 30px !important;
  background: var(--ds-bg-base) !important;
  color: var(--ds-text) !important;
  border: 1px solid var(--ds-border-strong) !important;
  border-radius: 4px !important;
  padding: 4px 28px 4px 8px !important;
  font-size: 12px !important;
  font-family: inherit !important;
  cursor: pointer !important;
  outline: none !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a8a8a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important;
  background-position: right 8px center !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.ds-select:hover:not(:disabled) {
  border-color: var(--ds-accent) !important;
}

.ds-select:focus-visible {
  border-color: var(--ds-accent) !important;
  box-shadow: 0 0 0 1px var(--ds-accent) !important;
}

/* Dictation Card */
.ds-dictation-card {
  background: var(--ds-bg-base) !important;
  border: 1px solid var(--ds-border) !important;
  border-radius: 5px !important;
  padding: 10px !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
}

.ds-mic-btn {
  height: 32px !important;
  border-radius: 4px !important;
  border: 1px solid var(--ds-danger) !important;
  background: rgba(229, 83, 75, 0.12) !important;
  color: #fca5a5 !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 7px !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
}

.ds-mic-btn:hover {
  background: rgba(229, 83, 75, 0.22) !important;
}

.ds-mic-btn.recording {
  background: var(--ds-danger) !important;
  color: #fff !important;
  animation: ds-pulse 1.5s infinite !important;
}

@keyframes ds-pulse {
  0% { box-shadow: 0 0 0 0 rgba(229, 83, 75, 0.5); }
  70% { box-shadow: 0 0 0 6px rgba(229, 83, 75, 0); }
  100% { box-shadow: 0 0 0 0 rgba(229, 83, 75, 0); }
}

.ds-audio-meter {
  height: 6px !important;
  background: rgba(255, 255, 255, 0.06) !important;
  border-radius: 3px !important;
  overflow: hidden !important;
}

.ds-audio-bar {
  height: 100% !important;
  width: 0% !important;
  background: #3fb950 !important;
  border-radius: 3px !important;
  transition: width 0.1s linear !important;
}

/* Presets List */
.ds-presets-list {
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
}

.ds-preset-item {
  background: var(--ds-bg-base) !important;
  border: 1px solid var(--ds-border) !important;
  border-radius: 4px !important;
  padding: 7px 9px !important;
  cursor: pointer !important;
  transition: all 0.12s ease !important;
  text-align: left !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 2px !important;
}

.ds-preset-item:hover {
  border-color: var(--ds-border-strong) !important;
  background: var(--ds-bg-hover) !important;
}

.ds-preset-item.active {
  border-color: var(--ds-accent) !important;
  background: color-mix(in srgb, var(--ds-accent) 14%, transparent) !important;
}

.ds-preset-header {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
}

.ds-preset-name {
  font-size: 12px !important;
  font-weight: 600 !important;
  color: var(--ds-text) !important;
}

.ds-preset-desc {
  font-size: 11px !important;
  color: var(--ds-text-muted) !important;
  line-height: 1.3 !important;
}

/* Custom Instructions Input */
.ds-instructions-input {
  width: 100% !important;
  background: var(--ds-bg-base) !important;
  border: 1px solid var(--ds-border-strong) !important;
  border-radius: 4px !important;
  color: var(--ds-text) !important;
  padding: 7px 9px !important;
  font-size: 12px !important;
  font-family: inherit !important;
  resize: vertical !important;
  min-height: 65px !important;
  outline: none !important;
  line-height: 1.4 !important;
}

.ds-instructions-input:focus {
  border-color: var(--ds-accent) !important;
  box-shadow: 0 0 0 1px var(--ds-accent) !important;
}

/* \u2500\u2500\u2500 Vertical Stack: Input (Top) & Output (Bottom) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-stack-workspace {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  min-width: 0 !important;
  background: var(--ds-bg-base) !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* Spec Title Sub-header */
.ds-stack-header {
  padding: 7px 16px !important;
  background: var(--ds-bg-header) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  gap: 12px !important;
  flex-shrink: 0 !important;
}

.ds-title-field {
  flex: 1 !important;
  background: transparent !important;
  border: none !important;
  outline: none !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  color: var(--ds-text) !important;
  font-family: inherit !important;
  padding: 2px 4px !important;
}

.ds-title-field:focus {
  background: var(--ds-bg-panel) !important;
  border-radius: 3px !important;
  box-shadow: 0 0 0 1px var(--ds-border-strong) !important;
}

/* Vertical Panes Container */
.ds-vertical-panes {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

/* TOP PANE: Raw Input */
.ds-section-input {
  flex: 0 0 42% !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 140px !important;
  background: var(--ds-bg-base) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  position: relative !important;
}

/* MIDDLE ACTION BAR */
.ds-mid-action-bar {
  height: 36px !important;
  background: var(--ds-bg-header) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  padding: 0 14px !important;
  flex-shrink: 0 !important;
  z-index: 5 !important;
}

.ds-mid-info {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  font-size: 11px !important;
  color: var(--ds-text-muted) !important;
}

.ds-mid-actions {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
}

/* BOTTOM PANE: Refined Output */
.ds-section-output {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 180px !important;
  background: var(--ds-bg-base) !important;
  position: relative !important;
  overflow: hidden !important;
}

/* Pane Headers */
.ds-pane-header {
  height: 32px !important;
  background: var(--ds-bg-panel) !important;
  border-bottom: 1px solid var(--ds-border) !important;
  padding: 0 14px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  font-size: 12px !important;
  flex-shrink: 0 !important;
}

.ds-pane-title {
  display: flex !important;
  align-items: center !important;
  gap: 7px !important;
  font-weight: 600 !important;
}

.ds-badge {
  font-size: 10px !important;
  font-weight: 600 !important;
  text-transform: uppercase !important;
  padding: 1px 6px !important;
  border-radius: 3px !important;
  letter-spacing: 0.04em !important;
}

.ds-badge-input {
  background: rgba(255, 255, 255, 0.08) !important;
  color: var(--ds-text-muted) !important;
}

.ds-badge-output {
  background: rgba(63, 185, 80, 0.15) !important;
  color: #7ee787 !important;
  border: 1px solid rgba(63, 185, 80, 0.3) !important;
}

.ds-pane-actions {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}

/* Textarea & Output Body */
.ds-input-textarea {
  width: 100% !important;
  height: 100% !important;
  background: transparent !important;
  color: var(--ds-text) !important;
  border: none !important;
  outline: none !important;
  padding: 12px 16px !important;
  font-size: 13.5px !important;
  line-height: 1.6 !important;
  font-family: var(--ds-font) !important;
  resize: none !important;
  overflow-y: auto !important;
}

.ds-input-textarea::placeholder {
  color: #64748b !important;
}

.ds-output-scroll {
  width: 100% !important;
  height: 100% !important;
  overflow-y: auto !important;
  padding: 14px 16px !important;
  font-size: 13.5px !important;
  line-height: 1.6 !important;
  white-space: pre-wrap !important;
  user-select: text !important;
  font-family: var(--ds-font) !important;
}

.ds-output-empty {
  height: 100% !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 10px !important;
  color: var(--ds-text-muted) !important;
  text-align: center !important;
  padding: 24px !important;
}

/* Diff Tokens */
.ds-diff-added {
  background: rgba(46, 160, 67, 0.22) !important;
  color: #7ee787 !important;
  padding: 1px 3px !important;
  border-radius: 3px !important;
}

.ds-diff-removed {
  background: rgba(229, 83, 75, 0.22) !important;
  color: #fca5a5 !important;
  text-decoration: line-through !important;
  padding: 1px 3px !important;
  border-radius: 3px !important;
}

.ds-diff-unchanged {
  color: var(--ds-text) !important;
}

/* \u2500\u2500\u2500 Bottom Status Bar \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-statusbar {
  height: 26px !important;
  background: var(--ds-bg-header) !important;
  border-top: 1px solid var(--ds-border) !important;
  display: flex !important;
  align-items: center !important;
  padding: 0 14px !important;
  font-size: 11px !important;
  color: var(--ds-text-muted) !important;
  gap: 16px !important;
  flex-shrink: 0 !important;
}

.ds-status-item {
  display: flex !important;
  align-items: center !important;
  gap: 5px !important;
}

.ds-kbd {
  background: var(--ds-bg-panel) !important;
  border: 1px solid var(--ds-border-strong) !important;
  padding: 1px 4px !important;
  border-radius: 3px !important;
  font-size: 10px !important;
  font-family: var(--ds-mono) !important;
}

/* \u2500\u2500\u2500 Studio Settings: Dictionary, Microphone & Sound Cues \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-dict-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.ds-dict-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.ds-dict-input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 6px 12px;
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
  border-radius: 8px;
  color: var(--text-primary, #e2e8f0);
  font-size: 12px;
  font-family: inherit;
  outline: none;
  color-scheme: dark;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.ds-dict-input:hover:not(:disabled) {
  border-color: var(--ds-text-subtle, #64748b);
}
.ds-dict-input:focus {
  border-color: var(--ds-accent, #3b82f6);
  box-shadow: 0 0 0 1px var(--ds-accent, #3b82f6);
}
.ds-dict-input::placeholder {
  color: var(--ds-text-subtle, #64748b);
}
.ds-dict-input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.ds-dict-add-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 8px;
  font-weight: 600;
  flex-shrink: 0;
}
.ds-dict-well {
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
  border-radius: 8px;
  padding: 12px;
  min-height: 54px;
  display: flex;
  align-items: center;
}
.ds-dict-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  list-style: none;
  margin: 0;
  padding: 0;
}
.ds-dict-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px 4px 12px;
  border-radius: 9999px;
  background: var(--ds-panel-bg, #181b20);
  border: 1px solid var(--ds-border, #2a2e37);
  color: var(--text-primary, #e2e8f0);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  max-width: 100%;
  transition: border-color 0.15s, background-color 0.15s;
}
.ds-dict-pill:hover {
  border-color: var(--ds-text-subtle, #64748b);
  background: rgba(255, 255, 255, 0.04);
}
.ds-dict-pill-text {
  overflow-wrap: anywhere;
  word-break: break-word;
}
.ds-dict-pill-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 9999px;
  background: transparent;
  color: var(--ds-text-muted, #94a3b8);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.15s, color 0.15s;
}
.ds-dict-pill-remove:hover {
  background: rgba(239, 68, 68, 0.18);
  color: #fca5a5;
}
.ds-dict-pill-remove:focus-visible {
  outline: 1px solid var(--ds-accent, #3b82f6);
  outline-offset: 1px;
}
.ds-dict-empty {
  font-size: 12px;
  color: var(--ds-text-subtle, #64748b);
}
.ds-dict-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
}
.ds-dict-count {
  font-size: 11px;
  color: var(--ds-text-muted, #94a3b8);
}
.ds-dict-clear-btn {
  border-radius: 9999px;
  padding: 4px 12px;
  font-size: 11px;
}
.ds-mic-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.ds-mic-row .ds-select {
  flex: 1;
  min-width: 0;
}
.ds-audio-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--ds-text-muted, #94a3b8);
  line-height: 1.4;
}
.ds-audio-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3fb950;
  flex-shrink: 0;
}
.ds-audio-dot.warn {
  background: #d29922;
}
.ds-toggle-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
}
.ds-toggle-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ds-toggle-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary, #e2e8f0);
}
.ds-switch {
  position: relative;
  width: 38px;
  height: 22px;
  border-radius: 9999px;
  background: #2d3340;
  border: 1px solid var(--ds-border, #2a2e37);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: background-color 0.16s, border-color 0.16s;
}
.ds-switch[aria-checked="true"] {
  background: var(--ds-accent, #3b82f6);
  border-color: var(--ds-accent, #3b82f6);
}
.ds-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  transition: transform 0.16s;
}
.ds-switch[aria-checked="true"]::after {
  transform: translateX(16px);
}
.ds-switch:focus-visible {
  outline: 2px solid var(--ds-accent, #3b82f6);
  outline-offset: 2px;
}
.ds-volume-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: var(--ds-input-bg, #0f1115);
  border: 1px solid var(--ds-border, #2a2e37);
  transition: opacity 0.15s;
}
.ds-volume-card.disabled {
  opacity: 0.48;
}
.ds-volume-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ds-volume-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ds-volume-slider {
  flex: 1;
  accent-color: var(--ds-accent, #3b82f6);
  cursor: pointer;
  height: 4px;
}
.ds-volume-slider:disabled {
  cursor: not-allowed;
}
.ds-volume-pct {
  min-width: 38px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary, #e2e8f0);
}

/* \u2500\u2500\u2500 Visibility Settings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ds-vis-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--text-primary, #e2e8f0);
}
.ds-vis-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.ds-vis-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
.ds-vis-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-muted, #94a3b8);
}
.ds-vis-status-slot {
  min-width: 56px;
  text-align: right;
}
.ds-vis-status {
  font-size: 11px;
  color: var(--text-muted, #94a3b8);
}
.ds-vis-error {
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 12px;
}
.ds-vis-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ds-vis-help {
  color: var(--text-muted, #94a3b8);
}
.ds-vis-note {
  margin: 0;
  font-size: 11px;
  color: var(--text-muted, #94a3b8);
}
`;var An="zcc-ext-draft-studio-styles";function X(){if(typeof document>"u")return;let e=document.getElementById(An);e||(e=document.createElement("style"),e.id=An,document.head.appendChild(e)),e.textContent!==Dt&&(e.textContent=Dt)}var Dn=globalThis.__ZCC_HOST_REACT__,F=Dn.Fragment;function i(e,t,n){return Dn.createElement(e,n===void 0?t:{...t,key:n})}var u=i;var Or="Dictation",Hr={idle:"Start dictation",starting:"Stop dictation",recording:"Stop dictation",processing:"Transcribing",error:"Start dictation"},Mn={position:"absolute",width:1,height:1,padding:0,margin:-1,overflow:"hidden",clip:"rect(0, 0, 0, 0)",whiteSpace:"nowrap",border:0};function kn({startSession:e=me}){let t=Pe(),n=Ee(),o=Ce(),r=!!_e(n?.scope,o).projectId;return ln(t,r)?i(jr,{startSession:e}):null}function jr({startSession:e=me}){X();let{phase:t,error:n,notice:o,onClick:r,cancel:a,clearNotice:d,level:s,seconds:l,autoStopped:c}=Pn({startSession:e}),p=t==="starting"||t==="recording"||t==="processing",m=t==="idle"&&!!o,f=`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`;return u("div",{className:`ds-mic ds-dictation-pill ds-phase-${t} ${m?"ds-has-notice":""}`,onClick:m?d:void 0,title:m?"Click to dismiss":void 0,children:[i("button",{type:"button",className:`ds-mic-button ds-mic-${t} ${p?"ds-pill-btn-stop":"ds-idle-icon"}`,"aria-label":Or,"aria-pressed":t==="recording"||t==="starting",title:Hr[t],disabled:t==="processing",onClick:r,style:m?{display:"none"}:void 0,children:t==="idle"||t==="error"?i("svg",{viewBox:"0 0 24 24",width:"16",height:"16","aria-hidden":"true",focusable:"false",children:i("path",{d:"M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0h-2a5 5 0 0 1-10 0H5Zm6 9h2v-3h-2v3Z",fill:"currentColor"})}):t==="processing"?i("span",{className:"ds-mic-spinner","aria-hidden":"true"}):i("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:i("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2.5",fill:"currentColor"})})}),m?u("span",{role:"status",className:"ds-notice-content",children:[i("span",{className:"ds-notice-check",children:"\u2713"}),i("span",{className:"ds-pill-status",children:o})]}):null,t==="starting"?u(F,{children:[u("div",{className:"ds-pill-timer-badge",children:[i("div",{className:"ds-pill-dot ds-pill-dot-starting"}),i("span",{className:"ds-pill-timer-text",children:"0:00"})]}),u("div",{className:"ds-pill-center",role:"status",children:[i("span",{className:"ds-mic-spinner","aria-hidden":"true"}),i("span",{className:"ds-pill-status",children:"Requesting microphone\u2026"})]})]}):null,t==="recording"?u(F,{children:[u("div",{className:"ds-pill-timer-badge",children:[i("div",{className:"ds-pill-dot"}),u("span",{className:"ds-pill-timer-text",children:[i("span",{className:"ds-sr-only",style:Mn,children:"Recording "}),f]})]}),u("div",{className:"ds-pill-center",role:"status",children:[s===null?i("span",{className:"ds-sr-only",style:Mn,children:"Audio meter unavailable"}):null,i("span",{className:`ds-pill-waveform ${s===null?"animated":""}`,"aria-label":"Microphone audio activity",role:"meter","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":Math.round((s??.3)*100),children:[.4,.7,1,.7,.4].map((b,w)=>i("span",{className:"ds-pill-waveform-bar",style:s!==null?{height:`${Math.max(3,s*b*20)}px`}:void 0},w))}),i("span",{className:"ds-pill-status",children:"Listening..."}),s!==null&&s<.015&&l>=5?i("span",{className:"ds-mic-quiet-warning",children:"No audio detected \u2014 check your microphone."}):null]})]}):null,t==="processing"?u(F,{children:[i("div",{className:"ds-pill-timer-badge",children:i("span",{className:"ds-pill-timer-text",children:f})}),i("div",{className:"ds-pill-center",role:"status",children:u("span",{className:"ds-pill-status",children:[i("span",{className:"ds-mic-spinner","aria-hidden":"true"})," ",c?"Recording limit reached. ":"","Transcribing and refining\u2026"]})})]}):null,t==="starting"||t==="recording"?i("button",{type:"button",className:"ds-mic-cancel ds-pill-btn-cancel",onClick:a,"aria-label":"Cancel recording",title:"Cancel recording",children:i("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:i("path",{d:"M18 6L6 18M6 6l12 12",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round"})})}):null,t==="error"&&n?i("span",{role:"alert",className:"ds-pill-status ds-mic-error",children:n}):null]})}async function le(e){if(!e)return!1;if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.writeText=="function")try{return await navigator.clipboard.writeText(e),!0}catch{}if(typeof document<"u"){let t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.position="fixed",t.style.top="-9999px",t.style.left="-9999px",t.style.opacity="0";try{if(document.body.appendChild(t),t.focus(),t.select(),document.execCommand("copy"))return!0}catch{}finally{t.parentNode&&t.parentNode.removeChild(t)}}return!1}function Nn(){if(typeof navigator>"u")return"Ctrl+V";let e=navigator,t=e.userAgentData?.platform||e.platform||e.userAgent||"";return/mac|iphone|ipad|ipod/i.test(t)?"\u2318V":"Ctrl+V"}function Fr(e){try{e.focus({preventScroll:!0})}catch{e.focus()}}function Ur(){if(typeof document>"u"||typeof document.execCommand!="function"||!document.body)return{status:"unavailable"};let e=document.createElement("textarea");e.setAttribute("aria-hidden","true"),e.tabIndex=-1,e.style.position="fixed",e.style.top="-9999px",e.style.left="-9999px",e.style.opacity="0";let t=!1,n="",o=a=>{t=!0,n=a.clipboardData?.getData("text/plain")||a.clipboardData?.getData("text")||""},r=document.activeElement;try{e.addEventListener("paste",o,{once:!0}),document.body.appendChild(e),Fr(e);let a=document.execCommand("paste"),d=e.value||n;return d&&d.trim()?{status:"ok",text:d}:a&&t?{status:"empty"}:{status:"unavailable"}}catch{return{status:"unavailable"}}finally{if(e.removeEventListener("paste",o),e.parentNode&&e.parentNode.removeChild(e),r instanceof HTMLElement&&r!==e&&r.isConnected)try{r.focus({preventScroll:!0})}catch{}}}async function Ln(){if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.readText=="function")try{let e=await navigator.clipboard.readText();return e&&e.trim()?{status:"ok",text:e}:{status:"empty"}}catch{}return Ur()}var tt=[{code:"auto",label:"Detect automatically"},{code:"af",label:"Afrikaans"},{code:"ar",label:"Arabic"},{code:"hy",label:"Armenian"},{code:"az",label:"Azerbaijani"},{code:"eu",label:"Basque"},{code:"be",label:"Belarusian"},{code:"bn",label:"Bengali"},{code:"bs",label:"Bosnian"},{code:"bg",label:"Bulgarian"},{code:"ca",label:"Catalan"},{code:"zh",label:"Chinese"},{code:"hr",label:"Croatian"},{code:"cs",label:"Czech"},{code:"da",label:"Danish"},{code:"nl",label:"Dutch"},{code:"en",label:"English"},{code:"et",label:"Estonian"},{code:"fi",label:"Finnish"},{code:"fr",label:"French"},{code:"gl",label:"Galician"},{code:"ka",label:"Georgian"},{code:"de",label:"German"},{code:"el",label:"Greek"},{code:"gu",label:"Gujarati"},{code:"he",label:"Hebrew"},{code:"hi",label:"Hindi"},{code:"hu",label:"Hungarian"},{code:"is",label:"Icelandic"},{code:"id",label:"Indonesian"},{code:"ga",label:"Irish"},{code:"it",label:"Italian"},{code:"ja",label:"Japanese"},{code:"kn",label:"Kannada"},{code:"kk",label:"Kazakh"},{code:"ko",label:"Korean"},{code:"lv",label:"Latvian"},{code:"lt",label:"Lithuanian"},{code:"mk",label:"Macedonian"},{code:"ms",label:"Malay"},{code:"ml",label:"Malayalam"},{code:"mt",label:"Maltese"},{code:"mr",label:"Marathi"},{code:"ne",label:"Nepali"},{code:"no",label:"Norwegian"},{code:"fa",label:"Persian"},{code:"pl",label:"Polish"},{code:"pt",label:"Portuguese"},{code:"pa",label:"Punjabi"},{code:"ro",label:"Romanian"},{code:"ru",label:"Russian"},{code:"sr",label:"Serbian"},{code:"sk",label:"Slovak"},{code:"sl",label:"Slovenian"},{code:"es",label:"Spanish"},{code:"sw",label:"Swahili"},{code:"sv",label:"Swedish"},{code:"tl",label:"Tagalog"},{code:"ta",label:"Tamil"},{code:"te",label:"Telugu"},{code:"th",label:"Thai"},{code:"tr",label:"Turkish"},{code:"uk",label:"Ukrainian"},{code:"ur",label:"Urdu"},{code:"vi",label:"Vietnamese"},{code:"cy",label:"Welsh"}],ye="en",Mt=tt.filter(e=>e.code!=="auto");function ce(e){if(typeof e!="string")return;let t=e.trim().toLowerCase();if(t)return Mt.find(n=>n.code.toLowerCase()===t||n.label.toLowerCase()===t)}var Vr={[T.improve]:"Improve writing",[T.executive]:"Summarize",[T.spec]:"Technical spec",[T.prompt]:"AI prompt",[T.custom]:"Custom",[T.translate]:"Translate"},Br={standard:"Standard",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom"},nt={composer:"Composer",home:"Home",studio:"Draft Studio"},kt={system:"Zana Voice","local-whisper":"Local Whisper","google-gemini":"Google Gemini",google:"Google Gemini",openai:"OpenAI",anthropic:"Anthropic",assistant:"Zana Assistant"};function _n(e){if(e.presetId===T.translate||e.targetLanguage){let o=e.targetLanguage?ce(e.targetLanguage)?.label??e.targetLanguage:null;return o?`Translate \xB7 ${o}`:"Translate"}if(e.presetId===T.prompt||e.promptStyle){let o=e.promptStyle?se[e.promptStyle]??e.promptStyle:null;return o?`AI prompt \xB7 ${o}`:"AI prompt"}let t=e.presetId?Vr[e.presetId]:null,n=e.tone?Br[e.tone]??e.tone:null;return t==="Improve writing"&&n?`Improve \xB7 ${n}`:t||(n?`Refinement \xB7 ${n}`:"Refinement")}function ot(e){return e.kind==="dictation"?"Dictation":e.kind==="dictation_cleanup"?e.presetId||e.targetLanguage||e.promptStyle?`Dictation + ${_n(e)}`:"Dictation + Cleanup":_n(e)}function rt(e){if(e===null||!Number.isFinite(e)||e<0)return null;if(e<1e3)return`${Math.round(e)}ms`;let t=Math.round(e/1e3);if(t<60)return`${t}s`;let n=Math.floor(t/60),o=t%60;return`${n}m ${String(o).padStart(2,"0")}s`}function On(e,t=Date.now()){let n=Math.max(0,Math.floor((t-e)/1e3));if(n<60)return"Just now";let o=Math.floor(n/60);if(o<60)return`${o}m ago`;let r=Math.floor(o/60);if(r<24)return`${r}h ago`;try{return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}catch{return`${Math.floor(r/24)}d ago`}}function Hn(e){try{return new Date(e).toLocaleString(void 0,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return String(e)}}function jn(e,t=Date.now()){let n=new Date(t);n.setHours(0,0,0,0);let o=new Date(n.getTime()-864e5),r={Today:[],Yesterday:[],Earlier:[]};for(let a of e)a.createdAt>=n.getTime()?r.Today.push(a):a.createdAt>=o.getTime()?r.Yesterday.push(a):r.Earlier.push(a);return["Today","Yesterday","Earlier"].filter(a=>r[a].length>0).map(a=>({label:a,entries:r[a]}))}function Nt(e){let t=e.trim();return`${t?t.split(/\s+/).length:0} words \xB7 ${e.length} chars`}var zr=globalThis.__ZCC_HOST_REACT_DOM__;var Lt=zr?.createPortal;var $r=new Set(["Shift","Control","Alt","Meta","AltGraph","CapsLock","NumLock","ScrollLock"]);function Un(){let e=typeof document<"u"?document.activeElement:null;if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement)return{kind:"input",element:e,start:e.selectionStart,end:e.selectionEnd};if(typeof window>"u"||typeof window.getSelection!="function")return{kind:"none"};let t=window.getSelection();return!t||t.rangeCount===0?{kind:"none"}:{kind:"dom",anchorNode:t.anchorNode,anchorOffset:t.anchorOffset,focusNode:t.focusNode,focusOffset:t.focusOffset,text:t.toString()}}function Gr(e,t){return e.kind!==t.kind?!1:e.kind==="input"?e.element===t.element&&e.start===t.start&&e.end===t.end:e.kind==="dom"?e.anchorNode===t.anchorNode&&e.anchorOffset===t.anchorOffset&&e.focusNode===t.focusNode&&e.focusOffset===t.focusOffset&&e.text===t.text:!0}function Yr(e){let t=e.nativeEvent;return t.button===2||(t.buttons&2)!==0||t.pointerType==="mouse"||t.pointerType==="touch"||t.pointerType==="pen"}function Wr(e,t){if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement){let r=e.selectionStart??0,a=e.selectionEnd??0;return r!==a?e.value.slice(r,a):""}if(typeof window>"u"||typeof window.getSelection!="function")return"";let n=window.getSelection();if(!n||n.isCollapsed||n.rangeCount===0)return"";let o=n.toString();if(!o)return"";if(t){let r=n.anchorNode?t.contains(n.anchorNode):!1,a=n.focusNode?t.contains(n.focusNode):!1;if(!r&&!a)return""}return o}function Vn(e){return e.key==="ArrowDown"||e.key==="ArrowUp"||e.key==="Tab"&&!e.shiftKey}function Kr(e,t,n){return!(t||$r.has(e.key)||n&&Vn(e))}function qr(e,t,n){let o=()=>{t()||n(!1)},r=()=>{t()||Gr(e,Un())||n(!1)};return document.addEventListener("input",o,!0),document.addEventListener("selectionchange",r),()=>{document.removeEventListener("input",o,!0),document.removeEventListener("selectionchange",r)}}function Zr(e,t,n,o=!1,r){R(()=>{if(!e)return;let a=()=>!!(t.current&&t.current.contains(document.activeElement)),d=()=>!!(r?.current&&r.current.contains(document.activeElement)),s=f=>{t.current&&!t.current.contains(f.target)&&n(!1)},l=f=>{f.key==="Escape"?(f.preventDefault(),n(!0)):o&&Kr(f,a(),d())&&n(!1)},c=f=>{let b=f.target;b&&(t.current?.contains(b)||r?.current?.contains(b)||n(!1))},p=()=>n(!1);document.addEventListener("mousedown",s),document.addEventListener("keydown",l),document.addEventListener("focusin",c),window.addEventListener("scroll",p,!0),window.addEventListener("blur",p);let m=o?qr(Un(),a,n):void 0;return()=>{document.removeEventListener("mousedown",s),document.removeEventListener("keydown",l),document.removeEventListener("focusin",c),window.removeEventListener("scroll",p,!0),window.removeEventListener("blur",p),m?.()}},[e,t,n,o,r])}function Xr(e){e&&e.isConnected&&typeof e.focus=="function"&&e.focus({preventScroll:!0})}function it(e){let[t,n]=g(null),o=x(null),r=x(null),a=x(e?.onCopied),d=x(e?.onCopyFailed);a.current=e?.onCopied,d.current=e?.onCopyFailed;let s=h((p=!1)=>{let m=r.current;r.current=null,n(null),p&&Xr(m)},[]),l=h(p=>{let m=Wr(p.target,p.currentTarget);if(!m){r.current=null,n(null);return}p.preventDefault(),p.stopPropagation();let f=typeof document<"u"?document.activeElement:null,b=f instanceof HTMLElement&&f!==document.body?f:p.target instanceof HTMLElement?p.target:p.currentTarget;r.current=b,n({x:p.clientX,y:p.clientY,text:m,openedByPointer:Yr(p),sourceElement:b})},[]),c=h(async()=>{if(!t)return;let p=t.text;s(!0),await le(p)?a.current?.():d.current?.()},[s,t]);return Zr(!!t,o,s,!!t?.openedByPointer,r),{menu:t,menuRef:o,closeMenu:s,handleContextMenu:l,handleCopySelection:c}}var Fn=8,Jr=156,Qr=44,ei=1024,ti=768;function ni(e){let t=typeof window<"u"&&window.innerWidth>0?window.innerWidth:ei,n=typeof window<"u"&&window.innerHeight>0?window.innerHeight:ti;return{left:Math.max(Fn,Math.min(e.x,t-Jr)),top:Math.max(Fn,Math.min(e.y,n-Qr))}}function oi({buttonRef:e,onCopy:t}){return u("button",{ref:e,type:"button",role:"menuitem",className:"ds-context-menu-item",onClick:t,children:[i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z"})}),i("span",{children:"Copy"})]})}function st({menu:e,menuRef:t,onCopy:n}){let o=x(null);if(R(()=>{if(!e)return;if(!e.openedByPointer){o.current?.focus({preventScroll:!0});return}let s=l=>{Vn(l)&&(t.current&&t.current.contains(document.activeElement)||!e.sourceElement||!e.sourceElement.contains(document.activeElement)||(l.preventDefault(),o.current?.focus({preventScroll:!0})))};return document.addEventListener("keydown",s),()=>document.removeEventListener("keydown",s)},[e,t]),!e)return null;let{left:r,top:a}=ni(e),d=i("div",{ref:t,className:"ds-context-menu",role:"menu","aria-label":"Selection actions",style:{left:r,top:a},onMouseDown:s=>s.preventDefault(),children:i(oi,{buttonRef:o,onCopy:n})});return typeof Lt=="function"&&typeof document<"u"&&document.body?Lt(d,document.body):d}function Bn(e){return e?e.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]+/gu)||[]:[]}var zn=1200;function at(e,t){if(!e&&!t)return[];if(e===t)return[{type:"unchanged",text:e}];if(!e)return[{type:"added",text:t}];if(!t)return[{type:"removed",text:e}];let n=Bn(e),o=Bn(t),r=n.length,a=o.length;if(r>zn||a>zn)return[{type:"removed",text:e},{type:"added",text:t}];let d=a+1,s=new Uint32Array((r+1)*d);for(let f=1;f<=r;f++){let b=f*d,w=(f-1)*d,v=n[f-1];for(let S=1;S<=a;S++)if(v===o[S-1])s[b+S]=s[w+(S-1)]+1;else{let I=s[b+(S-1)],y=s[w+S];s[b+S]=I>y?I:y}}let l=[],c=r,p=a;for(;c>0||p>0;){let f=c*d,b=(c-1)*d;c>0&&p>0&&n[c-1]===o[p-1]?(l.push({type:"unchanged",text:n[c-1]}),c--,p--):p>0&&(c===0||s[f+(p-1)]>=s[b+p])?(l.push({type:"added",text:o[p-1]}),p--):c>0&&(p===0||s[f+(p-1)]<s[b+p])&&(l.push({type:"removed",text:n[c-1]}),c--)}l.reverse();let m=[];for(let f of l)m.length>0&&m[m.length-1].type===f.type?m[m.length-1].text+=f.text:m.push({...f});return m}function ri({rawText:e,outputText:t,onContextMenu:n}){let o=N(()=>at(e,t),[t,e]);return u("div",{className:"ds-history-text-card",children:[i("div",{className:"ds-pane-header",children:i("span",{className:"ds-pane-title",children:"Word Diff (Raw \u2192 Refined)"})}),i("div",{className:"ds-history-text-body","data-testid":"history-diff-view",onContextMenu:n,children:o.map((r,a)=>i("span",{className:r.type==="added"?"ds-diff-added":r.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:r.text},a))})]})}function ii({entry:e,hasDistinctOutput:t,onContextMenu:n}){let o=e.kind==="refinement"?"Original Input":t?"Raw Transcript":"Transcript";return u(F,{children:[t?u("div",{className:"ds-history-text-card",children:[u("div",{className:"ds-pane-header",children:[i("span",{className:"ds-pane-title",children:"Refined Output"}),i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Nt(e.outputText)})]}),i("div",{className:"ds-history-text-body",onContextMenu:n,children:e.outputText})]}):null,u("div",{className:"ds-history-text-card",children:[u("div",{className:"ds-pane-header",children:[i("span",{className:"ds-pane-title",children:o}),i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Nt(e.rawText)})]}),i("div",{className:"ds-history-text-body",onContextMenu:n,children:e.rawText})]})]})}function si({customPrompt:e,onContextMenu:t}){return u("div",{className:"ds-history-text-card",children:[i("div",{className:"ds-pane-header",children:i("span",{className:"ds-pane-title",children:"Custom Instructions"})}),i("div",{className:"ds-history-text-body",style:{fontSize:12,color:"var(--ds-text-muted)"},onContextMenu:t,children:e})]})}function $n({entry:e,hasDistinctOutput:t,showDiff:n,onStatusNotice:o}){let r=it({onCopied:()=>o?.("Selected text copied to clipboard!"),onCopyFailed:()=>o?.("Failed to copy to clipboard.")});return u(F,{children:[e.customPrompt?i(si,{customPrompt:e.customPrompt,onContextMenu:r.handleContextMenu}):null,n&&t?i(ri,{rawText:e.rawText,outputText:e.outputText,onContextMenu:r.handleContextMenu}):i(ii,{entry:e,hasDistinctOutput:t,onContextMenu:r.handleContextMenu}),i(st,{menu:r.menu,menuRef:r.menuRef,onCopy:()=>void r.handleCopySelection()})]})}function ai({entry:e,projectName:t,onOpenThread:n}){let o=rt(e.audioDurationMs),r=rt(e.processingDurationMs);return u(F,{children:[u("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"},children:[u("div",{className:"ds-history-meta-row",children:[i("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:ot(e)}),i("span",{className:"ds-source-badge",children:nt[e.source]??e.source}),t?i("span",{className:"ds-badge ds-badge-project",children:t}):null,i("span",{children:Hn(e.createdAt)})]}),e.threadId&&n?i("button",{type:"button",className:"ds-btn",style:{padding:"4px 9px",fontSize:11},onClick:()=>n(e.threadId),children:"Open thread"}):null]}),u("div",{className:"ds-history-meta-row",children:[e.sttProvider?u("span",{className:"ds-pill",children:["STT: ",kt[e.sttProvider]??e.sttProvider,e.sttModel?` (${e.sttModel})`:""]}):null,e.llmProvider?u("span",{className:"ds-pill",children:["LLM: ",kt[e.llmProvider]??e.llmProvider,e.llmModel?` (${e.llmModel})`:""]}):null,o?u("span",{className:"ds-pill",children:["Recorded: ",o]}):null,r?u("span",{className:"ds-pill",children:["Processed: ",r]}):null]})]})}function di({entry:e,primaryText:t,hasDistinctOutput:n,showDiff:o,copiedTarget:r,onToggleDiff:a,onCopyText:d,onLoadIntoStudio:s,onInsertIntoComposer:l,onToggleStar:c,onDelete:p}){return u("div",{className:"ds-history-actions-bar",children:[i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:()=>s(e),children:"Load into Studio"}),i("button",{type:"button",className:"ds-btn",onClick:()=>l(t),children:"Insert into Composer"}),i("button",{type:"button",className:"ds-btn",onClick:()=>d(t,"output"),children:r==="output"?"Copied":n?"Copy Output":"Copy"}),n?u(F,{children:[i("button",{type:"button",className:"ds-btn",onClick:()=>d(e.rawText,"raw"),children:r==="raw"?"Copied Raw":"Copy Raw"}),i("button",{type:"button",className:"ds-btn","aria-pressed":o,onClick:a,children:o?"View Clean":"View Diff"})]}):null,u("button",{type:"button",className:"ds-btn","aria-pressed":e.starred,onClick:()=>c(e),children:[i("span",{className:e.starred?"ds-star-active":void 0,children:e.starred?"\u2605":"\u2606"}),i("span",{children:e.starred?"Starred":"Star"})]}),i("button",{type:"button",className:"ds-btn ds-btn-danger",style:{marginLeft:"auto"},onClick:()=>p(e),children:"Delete"})]})}function Gn({entry:e,projectName:t,showDiff:n,onToggleDiff:o,onCopyText:r,onLoadIntoStudio:a,onInsertIntoComposer:d,onToggleStar:s,onDelete:l,onOpenThread:c,onStatusNotice:p,copiedTarget:m}){let f=e.rawText!==e.outputText,b=e.outputText||e.rawText;return u("section",{className:"ds-history-detail-pane","aria-label":"Activity details",children:[u("div",{className:"ds-history-detail-header",children:[i(ai,{entry:e,projectName:t,onOpenThread:c}),i(di,{entry:e,primaryText:b,hasDistinctOutput:f,showDiff:n,copiedTarget:m,onToggleDiff:o,onCopyText:r,onLoadIntoStudio:a,onInsertIntoComposer:d,onToggleStar:s,onDelete:l})]}),e.refineNotice?u("div",{role:"status",style:{padding:"8px 12px",borderRadius:6,background:"rgba(234, 179, 8, 0.1)",border:"1px solid rgba(234, 179, 8, 0.3)",color:"#fde047",fontSize:12},children:["Cleanup fallback: ",e.refineNotice.message]}):null,i($n,{entry:e,hasDistinctOutput:f,showDiff:n,onStatusNotice:p})]})}var _t=`
  .ds-context-menu {
    --ds-panel-bg: var(--bg-panel, #1c1f26);
    --ds-border-strong: var(--border-strong, #3d4350);
    --ds-text: var(--text-primary, #dde3ec);
    --ds-text-muted: var(--text-muted, #8a93a3);
    --ds-accent: var(--accent, #3b82f6);
    --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --ds-radius-sm: 5px;
    --ds-radius-md: 7px;

    position: fixed;
    z-index: 1000;
    min-width: 140px;
    padding: 4px;
    border-radius: var(--ds-radius-md);
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border-strong);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.48);
    font-family: var(--ds-font);
    display: flex;
    flex-direction: column;
  }

  .ds-context-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 10px;
    border: 0;
    border-radius: var(--ds-radius-sm);
    background: transparent;
    color: var(--ds-text);
    font-size: 12.5px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    transition: background 0.1s, color 0.1s;
  }
  .ds-context-menu-item:hover {
    background: color-mix(in srgb, var(--ds-accent) 18%, transparent);
    color: var(--ds-text);
  }
  .ds-context-menu-item svg {
    width: 14px;
    height: 14px;
    fill: currentColor;
    color: var(--ds-text-muted);
    flex-shrink: 0;
  }
  .ds-context-menu-item:hover svg {
    color: var(--ds-accent);
  }
`,Oe=`
  .ds-container {
    --ds-bg: var(--bg-base, #15171c);
    --ds-panel-bg: var(--bg-panel, #1c1f26);
    --ds-panel-elevated: color-mix(in srgb, var(--ds-panel-bg) 94%, #ffffff);
    --ds-input-bg: var(--bg-input, #101216);
    --ds-hover-bg: var(--bg-hover, rgba(255, 255, 255, 0.05));
    --ds-border: var(--border, #2b2f38);
    --ds-border-strong: var(--border-strong, #3d4350);
    --ds-text: var(--text-primary, #dde3ec);
    --ds-text-muted: var(--text-muted, #8a93a3);
    --ds-text-subtle: var(--text-subtle, #64748b);
    --ds-accent: var(--accent, #3b82f6);
    --ds-accent-hover: var(--accent-hover, color-mix(in srgb, var(--ds-accent) 88%, #ffffff));
    --ds-accent-ink: var(--accent-foreground, #ffffff);
    --ds-danger: var(--danger, #ef7a6b);
    --ds-success: var(--success, #46c2ad);
    --ds-warning: #eab308;
    --ds-focus: var(--focus-ring, var(--ds-accent));
    --ds-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    --ds-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace);
    --ds-radius-sm: 5px;
    --ds-radius-md: 7px;
    --ds-radius-lg: 12px;

    display: flex;
    flex-direction: column;
    height: 100%;
    width: 100%;
    min-width: 0;
    background-color: var(--ds-bg);
    color: var(--ds-text);
    font-family: var(--ds-font);
    font-size: 13px;
    line-height: 1.5;
    overflow: hidden;
    box-sizing: border-box;
    container-type: inline-size;
    container-name: ds-studio;
  }

  .ds-container *,
  .ds-container *::before,
  .ds-container *::after {
    box-sizing: border-box;
  }

  .ds-container :where(button, select, input, textarea) {
    font-family: inherit;
    color: inherit;
  }

  .ds-container :focus-visible {
    outline: 2px solid var(--ds-focus);
    outline-offset: 1px;
  }

  /* \u2500\u2500\u2500 Header \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    border-bottom: 1px solid var(--ds-border);
    background-color: var(--ds-bg);
    flex-shrink: 0;
    gap: 12px;
    min-width: 0;
  }

  .ds-header-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .ds-header-title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13.5px;
    font-weight: 700;
    color: var(--ds-accent);
    letter-spacing: -0.015em;
    white-space: nowrap;
  }

  .ds-header-title-mark {
    width: 21px;
    height: 21px;
    border-radius: 6px;
    display: inline-grid;
    place-items: center;
    background: color-mix(in srgb, var(--ds-accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--ds-accent) 38%, transparent);
    color: var(--ds-accent);
    flex-shrink: 0;
  }

  .ds-header-title-mark svg {
    width: 12px;
    height: 12px;
    fill: currentColor;
  }

  .ds-header-divider {
    width: 1px;
    height: 18px;
    background: var(--ds-border-strong);
    flex-shrink: 0;
    margin: 0 2px;
  }

  .ds-header-nav {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 8px;
  }

  .ds-header-tab {
    border: 1px solid transparent;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 12px;
    font-weight: 500;
    padding: 4px 12px;
    border-radius: 5px;
    cursor: pointer;
    transition: background 0.12s, color 0.12s, border-color 0.12s, box-shadow 0.12s;
  }
  .ds-header-tab:hover {
    color: var(--ds-text);
    background: var(--ds-hover-bg);
  }
  .ds-header-tab.active {
    background: var(--ds-panel-bg);
    border-color: color-mix(in srgb, var(--ds-accent) 45%, var(--ds-border-strong));
    color: var(--ds-text);
    font-weight: 600;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
  }

  .ds-badge {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: var(--ds-radius-sm);
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    color: var(--ds-text-muted);
    font-weight: 500;
    white-space: nowrap;
  }

  .ds-badge-project {
    color: var(--ds-text-muted);
  }

  .ds-header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  /* \u2500\u2500\u2500 Buttons \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: var(--ds-radius-md);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--ds-border);
    background: transparent;
    color: var(--ds-text);
    transition: background 0.12s, border-color 0.12s, color 0.12s;
    user-select: none;
    white-space: nowrap;
  }
  .ds-btn:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
  }
  .ds-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ds-btn-ghost {
    border-color: transparent;
    background: transparent;
    color: var(--ds-text-muted);
    padding: 4px 8px;
  }
  .ds-btn-ghost:hover:not(:disabled) {
    background: var(--ds-hover-bg);
    border-color: transparent;
    color: var(--ds-text);
  }
  .ds-btn-ghost[aria-pressed="true"] {
    background: var(--ds-panel-bg);
    color: var(--ds-text);
  }

  .ds-container .ds-btn-primary {
    background: var(--ds-accent);
    color: var(--ds-accent-ink);
    border-color: var(--ds-accent);
    font-weight: 600;
  }
  .ds-container .ds-btn-primary:hover:not(:disabled) {
    background: var(--ds-accent-hover);
    border-color: var(--ds-accent-hover);
    color: var(--ds-accent-ink);
  }

  .ds-btn-danger {
    color: var(--ds-danger);
    border-color: color-mix(in srgb, var(--ds-danger) 45%, transparent);
  }
  .ds-btn-danger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ds-danger) 12%, transparent);
    border-color: var(--ds-danger);
  }

  .ds-btn-insert {
    width: 100%;
    height: 34px;
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
    font-weight: 600;
    border-radius: 8px;
  }
  .ds-btn-insert:hover:not(:disabled) {
    border-color: var(--ds-accent);
    background: var(--ds-panel-elevated);
  }

  /* \u2500\u2500\u2500 Banners \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-overwrite-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px;
    background: color-mix(in srgb, var(--ds-accent) 12%, var(--ds-panel-bg));
    border-bottom: 1px solid color-mix(in srgb, var(--ds-accent) 35%, var(--ds-border));
    font-size: 12px;
    flex-shrink: 0;
  }
  .ds-overwrite-actions {
    display: flex;
    gap: 6px;
  }

  .ds-banner-stack {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
  }

  .ds-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-radius: var(--ds-radius-md);
    font-size: 12px;
    line-height: 1.4;
  }
  .ds-banner-error {
    background: color-mix(in srgb, var(--ds-danger) 12%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-danger) 35%, transparent);
    color: var(--ds-danger);
  }
  .ds-banner-warn {
    background: color-mix(in srgb, var(--ds-warning) 10%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-warning) 30%, transparent);
    color: #fde047;
  }

  /* \u2500\u2500\u2500 Main Studio Split: Framed Stage + Docked Control Panel \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-studio-workspace {
    flex: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 304px;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-stage {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
    min-height: 0;
    min-width: 0;
    background:
      radial-gradient(900px 420px at 50% 0%, color-mix(in srgb, var(--ds-accent) 6%, transparent), transparent 70%),
      var(--ds-bg);
    overflow: hidden;
  }

  /* Framed Stage Panels */
  .ds-panel {
    flex: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    border-radius: var(--ds-radius-lg);
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
    overflow: hidden;
    transition: border-color 0.15s ease;
  }

  .ds-panel-draft {
    flex: 0.88;
    background: var(--ds-input-bg);
  }
  .ds-panel-draft:focus-within {
    border-color: var(--ds-border-strong);
  }

  .ds-panel-result {
    flex: 1.12;
    background: var(--ds-panel-elevated);
    border-color: color-mix(in srgb, var(--ds-accent) 26%, var(--ds-border));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.04),
      0 10px 28px rgba(0, 0, 0, 0.3);
  }
  .ds-panel-result:focus-within {
    border-color: color-mix(in srgb, var(--ds-accent) 44%, var(--ds-border-strong));
  }

  .ds-panel-head {
    height: 40px;
    padding: 0 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-panel-title-group {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .ds-panel-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ds-text-subtle);
    flex-shrink: 0;
  }
  .ds-panel-result .ds-panel-dot {
    background: var(--ds-accent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--ds-accent) 60%, transparent);
  }

  .ds-word-pill {
    font-size: 11px;
    color: var(--ds-text-muted);
    font-variant-numeric: tabular-nums;
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--ds-border);
    white-space: nowrap;
  }

  .ds-panel-foot {
    height: 36px;
    padding: 0 14px;
    border-top: 1px solid var(--ds-border);
    background: rgba(0, 0, 0, 0.14);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-foot-status {
    font-size: 11.5px;
    color: var(--ds-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ds-foot-hint {
    font-size: 11px;
    color: var(--ds-text-subtle);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .ds-pipeline-bridge {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    height: 22px;
    position: relative;
  }
  .ds-pipeline-bridge::before {
    content: "";
    position: absolute;
    left: 16px;
    right: 16px;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--ds-border), transparent);
    z-index: 0;
  }
  .ds-pipeline-chip {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 2px 11px;
    border-radius: 999px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border-strong);
    font-size: 11.5px;
    color: var(--ds-text-muted);
    white-space: nowrap;
  }

  /* Generic .ds-pane (preserved for HistoryDetailPane and LocalWhisperSettings) */
  .ds-pane {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    background: var(--ds-panel-bg);
    overflow: hidden;
  }

  .ds-pane-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 14px;
    border-bottom: 1px solid var(--ds-border);
    background: rgba(255, 255, 255, 0.02);
    color: var(--ds-text-muted);
    flex-shrink: 0;
    min-width: 0;
  }

  .ds-pane-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ds-text);
    margin: 0;
    white-space: nowrap;
  }

  .ds-pane-meta {
    font-size: 12px;
    color: var(--ds-text-muted);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .ds-pane-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .ds-seg {
    display: inline-flex;
    padding: 2px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    margin-right: 4px;
  }
  .ds-seg button {
    background: transparent;
    border: 0;
    padding: 3px 9px;
    border-radius: 5px;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    color: var(--ds-text-muted);
    transition: background 0.12s, color 0.12s;
  }
  .ds-seg button:hover:not(:disabled) {
    color: var(--ds-text);
  }
  .ds-seg button[aria-pressed="true"] {
    background: var(--ds-panel-elevated);
    color: var(--ds-text);
    font-weight: 600;
  }
  .ds-seg button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .ds-textarea {
    flex: 1;
    width: 100%;
    background: transparent;
    border: none;
    padding: 14px 18px;
    color: var(--ds-text);
    font-family: var(--ds-mono);
    font-size: 13.5px;
    line-height: 1.7;
    resize: none;
    outline: none;
    overflow-y: auto;
  }
  .ds-textarea.ds-result-textarea {
    font-family: var(--ds-font);
    font-size: 14.5px;
    line-height: 1.68;
  }
  .ds-textarea::placeholder {
    color: var(--ds-text-subtle);
  }
  .ds-textarea:focus-visible {
    outline: none;
  }

  .ds-output-view {
    flex: 1;
    width: 100%;
    padding: 14px 18px;
    color: var(--ds-text);
    font-family: var(--ds-mono);
    font-size: 13.5px;
    line-height: 1.7;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    user-select: text;
  }

  .ds-diff-added {
    background-color: color-mix(in srgb, var(--ds-success) 16%, transparent);
    color: var(--ds-success);
    border-radius: 3px;
    padding: 1px 2px;
  }

  .ds-diff-removed {
    background-color: color-mix(in srgb, var(--ds-danger) 14%, transparent);
    color: var(--ds-danger);
    text-decoration: line-through;
    border-radius: 3px;
    padding: 1px 2px;
  }

  .ds-diff-unchanged {
    color: inherit;
  }

  /* \u2500\u2500\u2500 Right Docked Control Panel (Inspector) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-inspector {
    display: flex;
    flex-direction: column;
    background: color-mix(in srgb, var(--ds-panel-bg) 52%, var(--ds-bg));
    border-left: 1px solid var(--ds-border);
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-inspector-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
  }

  .ds-ins-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-ins-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .ds-ins-label {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ds-text-muted);
  }

  .ds-ins-substatus {
    font-size: 11px;
    color: var(--ds-text-subtle);
  }

  .ds-voice-card {
    padding: 10px;
    border-radius: 10px;
    background: var(--ds-panel-bg);
    border: 1px solid var(--ds-border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ds-mic-trigger {
    width: 100%;
    height: 36px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--ds-danger) 40%, var(--ds-border-strong));
    background: color-mix(in srgb, var(--ds-danger) 10%, var(--ds-input-bg));
    color: #fca5a5;
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: background 0.14s, border-color 0.14s, color 0.14s, box-shadow 0.14s;
  }
  .ds-mic-trigger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ds-danger) 18%, var(--ds-input-bg));
    border-color: var(--ds-danger);
    color: #ffffff;
  }
  .ds-mic-trigger:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-mic-trigger.live {
    background: var(--ds-danger);
    border-color: var(--ds-danger);
    color: #ffffff;
    box-shadow: 0 0 16px color-mix(in srgb, var(--ds-danger) 38%, transparent);
  }
  .ds-mic-trigger svg {
    width: 15px;
    height: 15px;
    fill: currentColor;
    flex-shrink: 0;
  }

  .ds-recline {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ds-danger);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
  }

  .ds-meter-bar {
    flex: 1;
    height: 5px;
    background: var(--ds-input-bg);
    border-radius: 99px;
    overflow: hidden;
    min-width: 0;
  }

  .ds-meter-fill {
    height: 100%;
    background: var(--ds-danger);
    border-radius: 99px;
    transition: width 0.08s ease;
  }

  .ds-transcribing-line {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ds-text-muted);
    font-size: 11.5px;
  }

  .ds-popover-hint {
    font-size: 11px;
    color: var(--ds-text-muted);
    line-height: 1.4;
  }

  .ds-preset-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .ds-preset-card {
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    border-radius: 9px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    cursor: pointer;
    display: flex;
    align-items: flex-start;
    gap: 9px;
    transition: background 0.12s, border-color 0.12s;
  }
  .ds-preset-card:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
  }
  .ds-preset-card:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-preset-card.active {
    background: color-mix(in srgb, var(--ds-accent) 12%, var(--ds-panel-bg));
    border-color: color-mix(in srgb, var(--ds-accent) 55%, var(--ds-border));
  }

  .ds-preset-icon {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.04);
    display: grid;
    place-items: center;
    font-size: 12px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .ds-preset-card.active .ds-preset-icon {
    background: color-mix(in srgb, var(--ds-accent) 18%, transparent);
  }

  .ds-preset-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ds-text);
    line-height: 1.3;
  }
  .ds-preset-desc {
    font-size: 11px;
    color: var(--ds-text-muted);
    line-height: 1.35;
    margin-top: 2px;
  }

  .ds-tone-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
  }

  .ds-tone-chip {
    padding: 6px 8px;
    border-radius: 7px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text-muted);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    text-align: center;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .ds-tone-chip:hover:not(:disabled) {
    color: var(--ds-text);
    border-color: var(--ds-border-strong);
  }
  .ds-tone-chip:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .ds-tone-chip.active {
    background: color-mix(in srgb, var(--ds-accent) 14%, var(--ds-panel-bg));
    border-color: color-mix(in srgb, var(--ds-accent) 50%, var(--ds-border));
    color: var(--ds-text);
    font-weight: 600;
  }

  .ds-model-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .ds-refresh-btn {
    width: 30px;
    height: 30px;
    border-radius: var(--ds-radius-md);
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text-muted);
    cursor: pointer;
    display: inline-grid;
    place-items: center;
    font-size: 13px;
    flex-shrink: 0;
    transition: background 0.12s, border-color 0.12s, color 0.12s;
  }
  .ds-refresh-btn:hover:not(:disabled) {
    background: var(--ds-panel-bg);
    border-color: var(--ds-border-strong);
    color: var(--ds-text);
  }
  .ds-refresh-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .ds-custom-prompt-input {
    width: 100%;
    min-height: 68px;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--ds-text);
    font-size: 12px;
    line-height: 1.5;
    resize: vertical;
    outline: none;
  }
  .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }
  .ds-custom-prompt-input::placeholder {
    color: var(--ds-text-subtle);
  }

  .ds-autoclean-toggle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
    user-select: none;
    font-size: 12px;
    color: var(--ds-text-muted);
  }
  .ds-autoclean-toggle:hover {
    color: var(--ds-text);
  }
  .ds-autoclean-toggle input {
    margin: 0;
    cursor: pointer;
    accent-color: var(--ds-accent);
  }

  .ds-inspector-foot {
    padding: 12px 14px;
    border-top: 1px solid var(--ds-border);
    background: var(--ds-bg);
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }

  .ds-run-btn {
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    width: 100%;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 14px;
    border-radius: 9px;
    font-size: 12.5px;
  }

  .ds-container .ds-btn-primary.ds-run-btn.is-loading:disabled {
    opacity: 1;
    cursor: progress;
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--ds-accent) 45%, transparent), 0 0 14px color-mix(in srgb, var(--ds-accent) 28%, transparent);
    animation: ds-btn-pulse 1.5s ease-in-out infinite;
  }

  .ds-run-btn.is-loading::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 20%,
      rgba(255, 255, 255, 0.24) 50%,
      transparent 80%
    );
    transform: translateX(-100%);
    animation: ds-btn-shimmer 1.4s ease-in-out infinite;
    pointer-events: none;
  }

  .ds-run-spinner {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
    display: inline-block;
    flex-shrink: 0;
    animation: ds-spin-anim 0.75s linear infinite;
  }

  @keyframes ds-btn-shimmer {
    from { transform: translateX(-100%); }
    to { transform: translateX(100%); }
  }

  @keyframes ds-btn-pulse {
    0%, 100% { filter: brightness(1); }
    50% { filter: brightness(1.08); }
  }

  .ds-container .ds-kbd {
    font-family: var(--ds-mono);
    font-size: 11px;
    font-weight: 500;
    background: color-mix(in srgb, currentColor 16%, transparent);
    border: 1px solid color-mix(in srgb, currentColor 32%, transparent);
    border-bottom-width: 2px;
    border-radius: 4px;
    box-shadow: none;
    padding: 0 5px;
    color: inherit;
    line-height: 1.4;
  }

  .ds-notice {
    color: var(--ds-accent);
    font-weight: 500;
  }
  .ds-notice-success {
    color: var(--ds-success);
    font-weight: 500;
  }

  /* \u2500\u2500\u2500 Selection Context Menu \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
${_t}

  /* \u2500\u2500\u2500 Form Controls (Inspector / Settings compatibility) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-field-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
  }

  .ds-field-label {
    font-size: 11px;
    font-weight: 500;
    color: var(--ds-text-muted);
  }

  .ds-select {
    width: 100%;
    padding: 6px 8px;
    background-color: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    color: var(--ds-text);
    font-size: 12px;
    outline: none;
    cursor: pointer;
    transition: border-color 0.12s;
    min-width: 0;
  }
  .ds-select:hover:not(:disabled) {
    border-color: var(--ds-border-strong);
  }
  .ds-select:focus {
    border-color: var(--ds-accent);
  }
  .ds-select:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .ds-select option,
  .ds-select optgroup {
    background-color: var(--ds-panel-bg);
    color: var(--ds-text);
  }

  /* \u2500\u2500\u2500 Settings View \u2014 Flat Console with Sticky Nav \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-settings-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    min-width: 0;
    width: 100%;
    background: var(--ds-bg);
    overflow: hidden;
  }

  .ds-settings-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 24px;
    border-bottom: 1px solid var(--ds-border);
    background: var(--ds-bg);
    flex-shrink: 0;
  }

  .ds-settings-heading-group {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px 12px;
    min-width: 0;
  }

  .ds-settings-title {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.015em;
  }

  .ds-settings-subtitle {
    font-size: 12.5px;
    color: var(--ds-text-muted);
  }

  .ds-settings-topbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .ds-settings-status {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--ds-text-muted);
  }

  .ds-settings-body {
    display: grid;
    grid-template-columns: 210px minmax(0, 1fr);
    flex: 1;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .ds-settings-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 16px 12px;
    border-right: 1px solid var(--ds-border);
    background: var(--ds-bg);
    overflow-y: auto;
  }

  .ds-settings-nav-item {
    display: flex;
    align-items: center;
    width: 100%;
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: var(--ds-radius-md);
    padding: 6px 10px;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--ds-text-muted);
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .ds-settings-nav-item:hover {
    background: var(--ds-hover-bg);
    color: var(--ds-text);
  }
  .ds-settings-nav-item[aria-current="true"] {
    background: var(--ds-panel-bg);
    color: var(--ds-text);
    font-weight: 600;
    box-shadow: inset 2px 0 0 var(--ds-accent);
  }

  .ds-settings-scroll {
    flex: 1;
    min-width: 0;
    overflow-y: auto;
    scroll-behavior: smooth;
    padding: 4px 32px 48px;
  }

  .ds-settings-content {
    width: 100%;
    display: flex;
    flex-direction: column;
  }

  .ds-settings-section {
    padding: 24px 0;
    border-bottom: 1px solid var(--ds-border);
    display: flex;
    flex-direction: column;
    gap: 4px;
    scroll-margin-top: 8px;
  }
  .ds-settings-section:last-child {
    border-bottom: 0;
  }

  .ds-settings-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 8px;
  }

  .ds-settings-section-title {
    margin: 0;
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.01em;
  }

  .ds-settings-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(240px, 340px);
    gap: 8px 32px;
    align-items: start;
    padding: 12px 0;
  }
  .ds-settings-row + .ds-settings-row {
    border-top: 1px solid color-mix(in srgb, var(--ds-border) 55%, transparent);
  }
  .ds-settings-row.stacked {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .ds-settings-row-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    max-width: 60ch;
  }

  .ds-settings-row-label {
    font-size: 13px;
    font-weight: 500;
    color: var(--ds-text);
    line-height: 1.4;
  }

  .ds-settings-row-help {
    font-size: 12px;
    color: var(--ds-text-muted);
    line-height: 1.45;
  }

  .ds-settings-row-control {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    justify-self: stretch;
  }
  .ds-settings-row-control.end {
    align-items: flex-end;
    justify-content: center;
  }
  .ds-settings-row-control.inline-end {
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
  }
  .ds-settings-row-control.disabled {
    opacity: 0.5;
  }

  .ds-settings-note {
    margin: 0;
    font-size: 12.5px;
    color: var(--ds-text-muted);
    max-width: 60ch;
    line-height: 1.5;
  }

  .ds-settings-confirm {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: var(--ds-radius-md);
    background: color-mix(in srgb, var(--ds-danger) 10%, var(--ds-panel-bg));
    border: 1px solid color-mix(in srgb, var(--ds-danger) 35%, transparent);
  }

  /* Flatten embedded card markup (LocalWhisperSettings, VisibilitySettingsSection, toggle/volume cards) */
  .ds-settings-content .ds-pane {
    border: 0;
    border-radius: 0;
    background: transparent;
    padding: 0;
    overflow: visible;
  }
  .ds-settings-content .ds-pane-header {
    padding: 0 0 12px;
    border-bottom: 0;
    background: transparent;
  }
  .ds-settings-content .ds-pane-title {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ds-text);
    letter-spacing: -0.01em;
  }
  .ds-settings-content .ds-pane > div {
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
  .ds-settings-content .ds-toggle-card,
  .ds-settings-content .ds-volume-card {
    background: transparent;
    border: 0;
    border-radius: 0;
    padding: 0;
  }
  .ds-settings-content .ds-custom-prompt-input {
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: var(--ds-radius-md);
    padding: 8px 10px;
    min-height: 76px;
    resize: vertical;
    width: 100%;
    font-family: var(--ds-mono);
    font-size: 12.5px;
    line-height: 1.55;
  }
  .ds-settings-content .ds-custom-prompt-input:focus {
    border-color: var(--ds-accent);
  }

  @container ds-studio (max-width: 820px) {
    .ds-studio-workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .ds-stage {
      padding: 12px;
      gap: 10px;
    }
    .ds-inspector {
      border-left: 0;
      border-top: 1px solid var(--ds-border);
      max-height: 44%;
    }
  }

  @container ds-studio (max-width: 780px) {
    .ds-settings-topbar {
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .ds-settings-body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .ds-settings-nav {
      flex-direction: row;
      align-items: center;
      border-right: 0;
      border-bottom: 1px solid var(--ds-border);
      padding: 8px 12px;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 4px;
    }
    .ds-settings-nav-item {
      width: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ds-settings-nav-item[aria-current="true"] {
      box-shadow: inset 0 -2px 0 var(--ds-accent);
    }
    .ds-settings-scroll {
      padding: 4px 16px 32px;
    }
    .ds-settings-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .ds-settings-row-control.end,
    .ds-settings-row-control.inline-end {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }

  @media (max-width: 820px) {
    .ds-studio-workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .ds-stage {
      padding: 12px;
      gap: 10px;
    }
    .ds-inspector {
      border-left: 0;
      border-top: 1px solid var(--ds-border);
      max-height: 44%;
    }
  }

  @media (max-width: 780px) {
    .ds-settings-topbar {
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .ds-settings-body {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr);
    }
    .ds-settings-nav {
      flex-direction: row;
      align-items: center;
      border-right: 0;
      border-bottom: 1px solid var(--ds-border);
      padding: 8px 12px;
      overflow-x: auto;
      overflow-y: hidden;
      gap: 4px;
    }
    .ds-settings-nav-item {
      width: auto;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ds-settings-nav-item[aria-current="true"] {
      box-shadow: inset 0 -2px 0 var(--ds-accent);
    }
    .ds-settings-scroll {
      padding: 4px 16px 32px;
    }
    .ds-settings-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .ds-settings-row-control.end,
    .ds-settings-row-control.inline-end {
      align-items: flex-start;
      justify-content: flex-start;
    }
  }

  .ds-history-tab-panel {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* \u2500\u2500\u2500 Shared Layout & Pill Helpers (used by History view) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-workspace {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-editor-canvas {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ds-bg);
    padding: 16px 20px;
    gap: 12px;
  }

  .ds-pill {
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--ds-hover-bg);
    font-size: 10px;
  }

  /* \u2500\u2500\u2500 Empty / Detached / Hidden States \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  .ds-empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 32px 24px;
    gap: 12px;
  }

  .ds-empty-card {
    max-width: 420px;
    padding: 22px 24px;
    border-radius: var(--ds-radius-lg);
    border: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .ds-empty-icon {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    color: var(--ds-text-muted);
    display: grid;
    place-items: center;
  }
  .ds-empty-icon svg {
    width: 18px;
    height: 18px;
    fill: currentColor;
  }

  @keyframes ds-spin-anim {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .ds-spin {
    display: inline-block;
    animation: ds-spin-anim 1.2s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .ds-meter-fill,
    .ds-btn,
    .ds-header-tab,
    .ds-mic-trigger,
    .ds-preset-card,
    .ds-tone-chip,
    .ds-panel {
      transition: none;
    }
    .ds-spin,
    .ds-run-spinner,
    .ds-container .ds-btn-primary.ds-run-btn.is-loading:disabled,
    .ds-run-btn.is-loading::after {
      animation: none;
    }
  }
`;var Yn=50,li=180;function ci(e){let[t,n]=g(""),[o,r]=g(""),[a,d]=g("all"),[s,l]=g("all"),[c,p]=g(!1),[m,f]=g(e?"project":"all"),[b,w]=g("");R(()=>{f(e?"project":"all"),w("")},[e]),R(()=>{let y=setTimeout(()=>r(t.trim()),li);return()=>clearTimeout(y)},[t]);let v=e?m==="project"?e:null:b||null,S=!!(o||a!=="all"||s!=="all"||c||b),I=h(()=>{n(""),r(""),d("all"),l("all"),p(!1),w("")},[]);return{searchInput:t,setSearchInput:n,debouncedQuery:o,typeFilter:a,setTypeFilter:d,sourceFilter:s,setSourceFilter:l,starredOnly:c,setStarredOnly:p,scopeMode:m,setScopeMode:f,selectedProjectFilter:b,setSelectedProjectFilter:w,effectiveProjectId:v,hasActiveFilters:S,resetFilters:I}}function ui(e){let[t,n]=g([]),o=h(()=>{e.current.call(vn).then(a=>{a&&Array.isArray(a.projects)&&n(a.projects)}).catch(()=>{})},[e]);R(()=>{o()},[o]);let r=N(()=>new Map(t.map(a=>[a.id,a.name])),[t]);return{projects:t,projectNameById:r,loadProjects:o}}function pi(e,t,n,o,r){return h(async a=>{try{let d=await e.current.call(gn,{id:a.id,starred:!a.starred});if(!d?.ok||!d.entry){r?.("Could not update star status.");return}t&&!d.entry.starred?(n(s=>s.filter(l=>l.id!==a.id)),o(s=>Math.max(0,s-1))):n(s=>s.map(l=>l.id===a.id?d.entry:l))}catch{r?.("Could not update star status.")}},[r,e,n,o,t])}function mi(e,t,n,o){return h(async r=>{try{let a=await e.current.call(bn,{id:r.id});if(!a?.ok||!a.deleted){o?.("Could not delete history entry.");return}t(d=>d.filter(s=>s.id!==r.id)),n(d=>Math.max(0,d-1)),o?.("History entry deleted.")}catch{o?.("Could not delete history entry.")}},[o,e,t,n])}function fi(e,t,n,o){let[r,a]=g(!1),d=h(async s=>{a(!0);try{let l=await e.current.call(Ge,{projectId:t,includeStarred:s});if(!l?.ok){o?.("Could not clear history.");return}o?.(l.deletedCount===0?"No matching entries were cleared.":`Cleared ${l.deletedCount} history ${l.deletedCount===1?"entry":"entries"}.`),await n()}catch{o?.("Could not clear history.")}finally{a(!1)}},[t,o,n,e]);return{clearing:r,clearHistory:d}}function gi(e,t){let[n,o]=g([]),[r,a]=g(0),[d,s]=g(!1),[l,c]=g(!0),[p,m]=g(!0),[f,b]=g(!0),[w,v]=g(!1),[S,I]=g(null),y=x(0),P=h(async(A={})=>{let E=++y.current,D=A.append===!0;D?v(!0):b(!0),I(null);try{let L=await e.current.call(fn,{query:t.query||void 0,type:t.type,source:t.source,projectId:t.projectId,starredOnly:t.starredOnly,limit:A.limit??Yn,offset:A.offset??0});if(y.current!==E)return;let $=Array.isArray(L?.entries)?L.entries:[];o(W=>D?[...W,...$]:$),a(typeof L?.total=="number"?L.total:$.length),s(!!L?.hasMore),c(L?.historyEnabled!==!1),m(L?.storageAvailable!==!1)}catch(L){if(y.current!==E)return;I(L instanceof Error?L.message:"Could not load activity history.")}finally{y.current===E&&(b(!1),v(!1))}},[t.projectId,t.query,t.source,t.starredOnly,t.type,e]);return{entries:n,setEntries:o,total:r,setTotal:a,hasMore:d,historyEnabled:l,storageAvailable:p,loading:f,loadingMore:w,error:S,fetchEntries:P}}function bi({entriesRef:e,starredOnly:t,setEntries:n,setTotal:o,fetchEntries:r,loadProjects:a}){de(hn,d=>{let s=d&&typeof d=="object"?d:{},l=Math.max(Yn,e.current.length);if(s.action==="deleted"&&typeof s.id=="string"){if(!e.current.some(c=>c.id===s.id))return;n(c=>c.filter(p=>p.id!==s.id)),o(c=>Math.max(0,c-1));return}if(s.action==="starred"&&typeof s.id=="string"&&typeof s.starred=="boolean"){let c=e.current.some(p=>p.id===s.id);t&&s.starred&&!c?r({offset:0,limit:l,append:!1}):c&&t&&!s.starred?(n(p=>p.filter(m=>m.id!==s.id)),o(p=>Math.max(0,p-1))):c&&n(p=>p.map(m=>m.id===s.id?{...m,starred:s.starred}:m));return}if(s.action==="settingsChanged"){r({offset:0,limit:l,append:!1});return}r({offset:0,limit:l,append:!1}),(!s.action||s.action==="recorded"||s.action==="cleared"||s.action==="pruned")&&a()})}function Wn({rpc:e,projectId:t,onStatusNotice:n}){let o=x(e);o.current=e;let r=ci(t),{projects:a,projectNameById:d,loadProjects:s}=ui(o),[l,c]=g(null),p=gi(o,{query:r.debouncedQuery,type:r.typeFilter,source:r.sourceFilter,projectId:r.effectiveProjectId,starredOnly:r.starredOnly}),m=x(p.entries);m.current=p.entries;let f=h(()=>p.fetchEntries({offset:0,append:!1}),[p.fetchEntries]);R(()=>{f()},[f]),bi({entriesRef:m,starredOnly:r.starredOnly,setEntries:p.setEntries,setTotal:p.setTotal,fetchEntries:p.fetchEntries,loadProjects:s});let b=pi(o,r.starredOnly,p.setEntries,p.setTotal,n),w=mi(o,p.setEntries,p.setTotal,n),{clearing:v,clearHistory:S}=fi(o,r.effectiveProjectId,f,n),I=N(()=>p.entries.length===0?null:p.entries.find(y=>y.id===l)??p.entries[0],[p.entries,l]);return{...r,...p,clearing:v,toggleStar:b,deleteEntry:w,clearHistory:S,projects:a,projectNameById:d,selectedEntry:I,setSelectedId:c}}var vi=`
  .ds-history-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-history-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 16px;
    background: rgba(234, 179, 8, 0.1);
    border-bottom: 1px solid rgba(234, 179, 8, 0.25);
    color: #fde047;
    font-size: 12px;
    flex-shrink: 0;
  }

  .ds-history-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    flex-shrink: 0;
  }

  .ds-history-search-wrap {
    position: relative;
    flex: 1 1 200px;
    min-width: 160px;
    max-width: 340px;
    display: flex;
    align-items: center;
  }

  .ds-history-search {
    width: 100%;
    padding: 6px 26px 6px 10px;
    border-radius: 6px;
    border: 1px solid var(--ds-border);
    background: var(--ds-input-bg);
    color: var(--text-primary, #e2e8f0);
    font-size: 12px;
    outline: none;
  }
  .ds-history-search:focus {
    border-color: var(--ds-accent);
    box-shadow: 0 0 0 1px var(--ds-accent);
  }

  .ds-history-search-clear {
    position: absolute;
    right: 6px;
    border: none;
    background: transparent;
    color: var(--ds-text-muted);
    cursor: pointer;
    font-size: 13px;
    line-height: 1;
    padding: 2px 4px;
  }
  .ds-history-search-clear:hover {
    color: var(--text-primary, #e2e8f0);
  }

  .ds-segmented {
    display: inline-flex;
    align-items: center;
    background: var(--ds-input-bg);
    border: 1px solid var(--ds-border);
    border-radius: 6px;
    padding: 2px;
    gap: 2px;
  }

  .ds-segmented-btn {
    border: none;
    background: transparent;
    color: var(--ds-text-muted);
    font-size: 11.5px;
    font-weight: 500;
    padding: 4px 9px;
    border-radius: 4px;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.12s, color 0.12s;
  }
  .ds-segmented-btn:hover {
    color: var(--text-primary, #e2e8f0);
  }
  .ds-segmented-btn.active {
    background: rgba(59, 130, 246, 0.2);
    color: var(--text-primary, #e2e8f0);
  }

  .ds-history-confirm-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 16px;
    background: rgba(239, 68, 68, 0.1);
    border-bottom: 1px solid rgba(239, 68, 68, 0.35);
    font-size: 12px;
    flex-shrink: 0;
  }

  .ds-history-split {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .ds-history-list-pane {
    width: 340px;
    border-right: 1px solid var(--ds-border);
    background: var(--ds-panel-bg);
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    flex-shrink: 0;
  }

  .ds-history-group-header {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 6px 12px;
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--ds-text-subtle);
    background: var(--ds-panel-bg);
    border-bottom: 1px solid var(--ds-border);
  }

  .ds-history-row {
    width: 100%;
    text-align: left;
    border: none;
    border-bottom: 1px solid var(--ds-border);
    background: transparent;
    color: var(--text-primary, #e2e8f0);
    padding: 10px 12px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 5px;
    transition: background 0.12s;
  }
  .ds-history-row:hover {
    background: rgba(255, 255, 255, 0.04);
  }
  .ds-history-row.selected {
    background: rgba(59, 130, 246, 0.14);
    box-shadow: inset 3px 0 0 var(--ds-accent);
  }

  .ds-history-row-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .ds-history-row-badges {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    flex-wrap: wrap;
  }

  .ds-history-snippet {
    font-size: 12.5px;
    line-height: 1.4;
    color: var(--text-primary, #e2e8f0);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }

  .ds-history-row-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-size: 10.5px;
    color: var(--ds-text-subtle);
  }

  .ds-history-detail-pane {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding: 16px;
    gap: 14px;
    background: var(--bg-base, #121417);
  }

  .ds-history-detail-header {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--ds-border);
  }

  .ds-history-meta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--ds-text-muted);
  }

  .ds-history-actions-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .ds-history-text-card {
    border: 1px solid var(--ds-border);
    border-radius: 8px;
    background: var(--ds-panel-bg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .ds-history-text-body {
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-word;
    color: var(--text-primary, #e2e8f0);
    user-select: text;
    background: var(--ds-input-bg);
  }

  .ds-kind-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 4px;
    white-space: nowrap;
  }
  .ds-kind-dictation {
    background: rgba(59, 130, 246, 0.16);
    color: #93c5fd;
  }
  .ds-kind-dictation_cleanup {
    background: rgba(168, 85, 247, 0.16);
    color: #d8b4fe;
  }
  .ds-kind-refinement {
    background: rgba(34, 197, 94, 0.16);
    color: #86efac;
  }

  .ds-source-badge {
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.07);
    color: var(--ds-text-muted);
    white-space: nowrap;
  }

  .ds-star-active {
    color: #facc15;
  }

${_t}

  @media (max-width: 780px) {
    .ds-history-split {
      flex-direction: column;
    }
    .ds-history-list-pane {
      width: 100%;
      max-height: 40%;
      border-right: none;
      border-bottom: 1px solid var(--ds-border);
    }
  }
`;function hi({projectId:e,scopeMode:t,onScopeModeChange:n,selectedProjectFilter:o,onSelectedProjectFilterChange:r,projects:a}){return e?u("div",{className:"ds-segmented",role:"group","aria-label":"Project scope",children:[i("button",{type:"button",className:`ds-segmented-btn ${t==="project"?"active":""}`,"aria-pressed":t==="project",onClick:()=>n("project"),children:"This project"}),i("button",{type:"button",className:`ds-segmented-btn ${t==="all"?"active":""}`,"aria-pressed":t==="all",onClick:()=>n("all"),children:"All activity"})]}):a.length===0?null:u("select",{className:"ds-select",style:{width:"auto",minWidth:130},"aria-label":"Filter by project",value:o,onChange:d=>r(d.target.value),children:[i("option",{value:"",children:"All projects"}),a.map(d=>i("option",{value:d.id,children:d.name},d.id))]})}function yi({search:e,onSearchChange:t,typeFilter:n,onTypeFilterChange:o,sourceFilter:r,onSourceFilterChange:a,starredOnly:d,onStarredToggle:s,projectId:l,scopeMode:c,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,effectiveProjectId:b,projects:w,total:v,onRequestClear:S}){let I=b?"Clear project history":"Clear all";return u("div",{className:"ds-history-toolbar",children:[u("div",{className:"ds-history-search-wrap",children:[i("input",{type:"search",className:"ds-history-search","aria-label":"Search history",placeholder:"Search dictations & refinements\u2026",value:e,onChange:y=>t(y.target.value)}),e?i("button",{type:"button",className:"ds-history-search-clear","aria-label":"Clear search",onClick:()=>t(""),children:"\xD7"}):null]}),i("div",{className:"ds-segmented",role:"group","aria-label":"Activity type filter",children:[{id:"all",label:"All"},{id:"dictation",label:"Dictations"},{id:"refinement",label:"Refinements"}].map(y=>i("button",{type:"button",className:`ds-segmented-btn ${n===y.id?"active":""}`,"aria-pressed":n===y.id,onClick:()=>o(y.id),children:y.label},y.id))}),u("select",{className:"ds-select",style:{width:"auto",minWidth:120},"aria-label":"Filter by source",value:r,onChange:y=>a(y.target.value),children:[i("option",{value:"all",children:"All sources"}),i("option",{value:"composer",children:"Composer"}),i("option",{value:"home",children:"Home"}),i("option",{value:"studio",children:"Draft Studio"})]}),i(hi,{projectId:l,scopeMode:c,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,projects:w}),u("button",{type:"button",className:`ds-btn ${d?"ds-btn-primary":""}`,"aria-pressed":d,onClick:s,children:[i("span",{children:d?"\u2605":"\u2606"}),i("span",{children:"Starred"})]}),u("div",{style:{marginLeft:"auto",display:"flex",alignItems:"center",gap:8},children:[i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:v===1?"1 entry":`${v} entries`}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:v===0,onClick:S,children:I})]})]})}function xi({onOpenSettings:e}){return u("div",{className:"ds-history-banner",role:"status",children:[i("span",{children:"History recording is paused. New dictations and refinements will not be saved."}),i("button",{type:"button",className:"ds-btn",style:{padding:"3px 9px",fontSize:11},onClick:e,children:"Open Settings"})]})}function Si({heading:e,includeStarred:t,clearing:n,onIncludeStarredChange:o,onCancel:r,onConfirm:a}){return u("div",{className:"ds-history-confirm-bar",role:"alertdialog","aria-label":"Confirm clear history",children:[u("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[i("strong",{children:e}),u("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[i("input",{type:"checkbox",checked:t,onChange:d=>o(d.target.checked)}),i("span",{children:"Also delete starred entries"})]})]}),u("div",{style:{display:"flex",gap:6},children:[i("button",{type:"button",className:"ds-btn",disabled:n,onClick:r,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:n,onClick:a,children:n?"Clearing\u2026":"Confirm Clear"})]})]})}function wi({storageAvailable:e,error:t,loading:n,hasActiveFilters:o,onRetry:r,onResetFilters:a}){return e?t?i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",role:"alert",children:[i("div",{style:{fontSize:14,fontWeight:600},children:"Could not load history"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:t}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Retry"})]})}):n?i("div",{className:"ds-empty-state",children:i("span",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Loading activity history\u2026"})}):i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[i("div",{style:{fontSize:14,fontWeight:600},children:o?"No matching history entries":"No activity recorded yet"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:o?"Try clearing your search or adjusting filters to see more entries.":"Dictate from any composer or Draft Studio \u2014 or refine text in Studio \u2014 and it will appear here automatically."}),o?i("button",{type:"button",className:"ds-btn",onClick:a,children:"Reset filters"}):null]})}):i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[i("div",{style:{fontSize:14,fontWeight:600},children:"History storage is unavailable"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Draft Studio needs host database storage to save and browse dictation history."})]})})}function Ii({entry:e,isSelected:t,projectName:n,onSelect:o}){let r=(e.outputText||e.rawText).trim();return u("button",{type:"button",className:`ds-history-row ${t?"selected":""}`,"aria-current":t?"true":void 0,onClick:o,children:[u("div",{className:"ds-history-row-top",children:[u("div",{className:"ds-history-row-badges",children:[i("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:ot(e)}),i("span",{className:"ds-source-badge",children:nt[e.source]??e.source})]}),e.starred?i("span",{className:"ds-star-active","aria-label":"Starred",children:"\u2605"}):null]}),i("div",{className:"ds-history-snippet",children:r}),u("div",{className:"ds-history-row-meta",children:[i("span",{children:On(e.createdAt)}),n?i("span",{children:n}):null]})]})}function Ti({entries:e,selectedId:t,projectNameById:n,scopeMode:o,hasMore:r,loadingMore:a,onSelect:d,onLoadMore:s}){let l=N(()=>jn(e),[e]);return u("aside",{className:"ds-history-list-pane","aria-label":"Activity history list",children:[l.map(c=>u("div",{children:[i("div",{className:"ds-history-group-header",children:c.label}),c.entries.map(p=>{let m=o==="all"&&p.projectId?n.get(p.projectId)??p.projectId:null;return i(Ii,{entry:p,isSelected:t===p.id,projectName:m,onSelect:()=>d(p.id)},p.id)})]},c.label)),r?i("div",{style:{padding:12,textAlign:"center"},children:i("button",{type:"button",className:"ds-btn",disabled:a,onClick:s,children:a?"Loading\u2026":"Load more"})}):null]})}function Kn({rpc:e,projectId:t,onLoadIntoStudio:n,onInsertIntoComposer:o,onOpenSettings:r,onStatusNotice:a}){let d=Xe(),s=Wn({rpc:e,projectId:t,onStatusNotice:a}),l=s.selectedEntry?.id??null,[c,p]=g(null),[m,f]=g(null),b=x(null),[w,v]=g(!1),[S,I]=g(!1),y=l!==null&&c===l,P=l!==null&&m?.entryId===l?m.target:null;R(()=>()=>{b.current&&clearTimeout(b.current)},[]);let A=k=>{p(null),f(null),s.setSelectedId(k)},E=async(k,B)=>{let G=s.selectedEntry?.id??null;if(!await le(k)){a?.("Failed to copy to clipboard.");return}G&&(f({entryId:G,target:B}),b.current&&clearTimeout(b.current),b.current=setTimeout(()=>f(_=>_?.entryId===G&&_.target===B?null:_),2e3)),a?.(B==="raw"?"Raw text copied to clipboard.":"Text copied to clipboard.")},D=async()=>{let k=S;v(!1),I(!1),await s.clearHistory(k)},L=!s.storageAvailable||!!s.error||s.loading||s.entries.length===0,$=s.selectedEntry?.projectId?s.projectNameById.get(s.selectedEntry.projectId)??s.selectedEntry.projectId:null,W=s.effectiveProjectId?t&&s.scopeMode==="project"?"Clear history for this project?":`Clear history for ${s.projectNameById.get(s.effectiveProjectId)??s.effectiveProjectId}?`:"Clear all activity history?";return u("div",{className:"ds-history-shell","data-testid":"ds-history-view",children:[i("style",{children:vi}),s.historyEnabled?null:i(xi,{onOpenSettings:r}),i(yi,{search:s.searchInput,onSearchChange:s.setSearchInput,typeFilter:s.typeFilter,onTypeFilterChange:s.setTypeFilter,sourceFilter:s.sourceFilter,onSourceFilterChange:s.setSourceFilter,starredOnly:s.starredOnly,onStarredToggle:()=>s.setStarredOnly(k=>!k),projectId:t,scopeMode:s.scopeMode,onScopeModeChange:s.setScopeMode,selectedProjectFilter:s.selectedProjectFilter,onSelectedProjectFilterChange:s.setSelectedProjectFilter,effectiveProjectId:s.effectiveProjectId,projects:s.projects,total:s.total,onRequestClear:()=>{I(!1),v(!0)}}),w?i(Si,{heading:W,includeStarred:S,clearing:s.clearing,onIncludeStarredChange:I,onCancel:()=>v(!1),onConfirm:()=>void D()}):null,L?i(wi,{storageAvailable:s.storageAvailable,error:s.error,loading:s.loading,hasActiveFilters:s.hasActiveFilters,onRetry:()=>void s.fetchEntries(),onResetFilters:s.resetFilters}):u("div",{className:"ds-history-split",children:[i(Ti,{entries:s.entries,selectedId:s.selectedEntry?.id??null,projectNameById:s.projectNameById,scopeMode:s.scopeMode,hasMore:s.hasMore,loadingMore:s.loadingMore,onSelect:A,onLoadMore:()=>void s.fetchEntries({offset:s.entries.length,append:!0})}),s.selectedEntry?i(Gn,{entry:s.selectedEntry,projectName:$,showDiff:y,onToggleDiff:()=>p(k=>l!==null&&k!==l?l:null),onCopyText:(k,B)=>void E(k,B),onLoadIntoStudio:n,onInsertIntoComposer:o,onToggleStar:k=>void s.toggleStar(k),onDelete:k=>void s.deleteEntry(k),onOpenThread:typeof d?.toThread=="function"?k=>d.toThread(k):void 0,onStatusNotice:a,copiedTarget:P}):null]})]})}var qn="zcc:draft-studio:studio-draft:v1";function Ot(e){return e?`${qn}:project:${e}`:qn}var ee=[{id:"standard",label:"Standard",desc:"Fix grammar & clarity while keeping your natural tone and length."},{id:"grammar",label:"Grammar only",desc:"Fix only grammar, spelling, and punctuation without rewording or changing tone."},{id:"casual",label:"Casual",desc:"Relaxed, everyday phrasing \u2014 natural without sounding stiff."},{id:"conversational",label:"Conversational",desc:"Warm, natural, and easy to read \u2014 like speaking clearly."},{id:"formal",label:"Professional",desc:"Polished, respectful phrasing for emails, PRs, or stakeholders."},{id:"technical",label:"Technical",desc:"Precise, unambiguous engineering phrasing without fluff."}],te=[{id:"general",label:se.general,desc:"Adaptive Markdown prompt that scales structure to task complexity."},{id:"coding",label:se.coding,desc:"Actionable engineering prompt with context, constraints, and verification."},{id:"structured",label:se.structured,desc:"Modular XML-tagged template with clean section delimiters."},{id:"concise",label:se.concise,desc:"Compact, direct outcome-first prompt without decorative templates."}],He=[{id:T.improve,title:"Improve writing",icon:"\u2728",desc:"Fix grammar, phrasing & punctuation without extending length.",tone:"standard"},{id:T.executive,title:"Summarize",icon:"\u26A1",desc:"Condense into punchy bullet points.",instruction:"Summarize the core request into crisp, high-level executive bullet points.",tone:"formal"},{id:T.spec,title:"Create a technical spec",icon:"\u{1F4D0}",desc:"Format with Goals, Context, Steps.",instruction:"Transform into a structured technical spec with ## Goal, ## Architecture, and ## Implementation Steps.",tone:"technical"}],dt=[...He,{id:T.prompt,title:"Create an AI prompt",icon:"\u2726",desc:"Turn rough notes into a clear, structured AI prompt."},{id:T.translate,title:"Translate",icon:"\u{1F310}",desc:"Translate draft into another language."},{id:T.custom,title:"Custom instructions",icon:"\u2318",desc:"Describe any rewrite rule."}];function Ht(e,t){switch(e){case T.improve:return t?"Improving...":"Improve text";case T.executive:return t?"Summarizing...":"Summarize";case T.spec:return t?"Creating spec...":"Create spec";case T.prompt:return t?"Creating prompt...":"Create prompt";case T.custom:return t?"Running...":"Run instructions";case T.translate:return t?"Translating...":"Translate";default:return t?"Transforming...":"Transform text"}}function jt(e,t,n,o=se[Ke]){switch(e){case T.improve:return`\u2B07 Improve writing \xB7 ${t}`;case T.prompt:return`\u2B07 Create an AI prompt \xB7 ${o}`;case T.translate:return`\u2B07 Translate \xB7 ${ce(n)?.label??n}`;case T.custom:return"\u2B07 Custom instructions";default:return`\u2B07 ${He.find(r=>r.id===e)?.title??"Refine pipeline"}`}}var Zn={system:"Host STT",openai:"OpenAI","google-gemini":"Google Gemini","local-whisper":"Local Whisper"};function ne(e){return e==="openai"||e==="google-gemini"}var Ft=[{id:"google-gemini",label:"Google Gemini"},{id:"local-whisper",label:"Local Whisper (on this device)"},{id:"openai",label:"OpenAI (Whisper)"},{id:"system",label:"System (Zana Voice)"}],Xn=[{id:"assistant",displayName:"Zana Assistant",models:[{id:"assistant",key:"assistant",label:"Default Assistant (Host Agent)",providerId:"assistant"}]}],Ut=[1500,3e3];var ct="::";function je(e,t){return`${e}${ct}${t}`}function Vt(e){let t=e.trim(),n=t?t.split(/\s+/).length:0;return`${n} ${n===1?"word":"words"}`}function Bt(e){let t=Math.floor(e/60),n=Math.floor(e%60);return`${t}:${String(n).padStart(2,"0")}`}var lt={inputText:"",outputText:"",historyEntryId:null,resultHistoryEntryId:null,selectedProviderId:"assistant",selectedModelId:"assistant",userManuallySelected:!1,sttProvider:"system",sttModel:"",selectedPresetId:T.improve,selectedToneId:"standard",selectedPromptStyle:"general",targetLanguage:ye,customPrompt:""};function Jn(e){return typeof e=="string"&&e.trim()?e.trim():null}function Ri(e){let t=T.improve,n="standard",o="general";return e.selectedPresetId==="polish"?t=T.improve:e.selectedPresetId==="chat"?(t=T.improve,n="conversational"):typeof e.selectedPresetId=="string"&&Ie.has(e.selectedPresetId)&&(t=e.selectedPresetId),typeof e.selectedToneId=="string"&&ee.some(r=>r.id===e.selectedToneId)&&(n=e.selectedToneId),typeof e.selectedPromptStyle=="string"&&te.some(r=>r.id===e.selectedPromptStyle)&&(o=e.selectedPromptStyle),{selectedPresetId:t,selectedToneId:n,selectedPromptStyle:o}}function Qn(e){if(!e)return lt;let t=JSON.parse(e);if(!t||typeof t!="object"||Array.isArray(t))return lt;let n=t,o=typeof n.inputText=="string"?n.inputText:"",r=typeof n.outputText=="string"?n.outputText:"",a=Jn(n.historyEntryId),d=o.trim()?a:null,s=r.trim()?n.resultHistoryEntryId!==void 0?Jn(n.resultHistoryEntryId):a:null,{selectedPresetId:l,selectedToneId:c,selectedPromptStyle:p}=Ri(n);return{inputText:o,outputText:r,historyEntryId:d,resultHistoryEntryId:s,selectedProviderId:typeof n.selectedProviderId=="string"&&n.selectedProviderId||"assistant",selectedModelId:typeof n.selectedModelId=="string"&&n.selectedModelId||"assistant",userManuallySelected:n.userManuallySelected===!0,sttProvider:typeof n.sttProvider=="string"&&n.sttProvider||"system",sttModel:typeof n.sttModel=="string"?n.sttModel:"",selectedPresetId:l,selectedToneId:c,selectedPromptStyle:p,targetLanguage:ce(n.targetLanguage)?.code??ye,customPrompt:typeof n.customPrompt=="string"?n.customPrompt:""}}function Ei(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Zm7 13 1.1 2.9L23 19l-2.9 1.1L19 23l-1.1-2.9L15 19l2.9-1.1L19 15Z"})})}function ut(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"})})}function eo(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2"})})}function Ci(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M19 11h-2a5 5 0 0 1-.82 2.75l1.46 1.46A6.96 6.96 0 0 0 19 11Zm-4 .17V5a3 3 0 0 0-5.88-.82L15 10.06v1.11ZM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.44 2.63l1.64 1.64A4.96 4.96 0 0 1 12 16a5 5 0 0 1-5-5H5a7 7 0 0 0 6 6.92V21h2v-3.08a6.9 6.9 0 0 0 3.44-1.3l3.29 3.29L21 18.64 4.27 3Z"})})}function to({showProjectBadge:e}){return u(F,{children:[u("span",{className:"ds-header-title",children:[i("span",{className:"ds-header-title-mark","aria-hidden":"true",children:i(Ei,{})}),i("span",{children:"Draft Studio"})]}),e?i("span",{className:"ds-badge ds-badge-project",children:"Project"}):null]})}function Pi({settingsOpen:e,activeTab:t,onSelectTab:n}){let o=r=>!e&&t===r;return u("nav",{className:"ds-header-nav",role:"tablist","aria-label":"Draft Studio views",children:[i("button",{type:"button",role:"tab","aria-selected":o("studio"),className:`ds-header-tab ${o("studio")?"active":""}`,onClick:()=>n("studio"),children:"Studio"}),i("button",{type:"button",role:"tab","aria-selected":o("history"),className:`ds-header-tab ${o("history")?"active":""}`,onClick:()=>n("history"),children:"History"})]})}function no({projectId:e,settingsOpen:t,activeTab:n,headerActions:o,onSelectTab:r,onToggleSettings:a}){return u("header",{className:"ds-header",children:[u("div",{className:"ds-header-left",children:[i(to,{showProjectBadge:!!e}),i("span",{className:"ds-header-divider","aria-hidden":"true"}),i(Pi,{settingsOpen:t,activeTab:n,onSelectTab:r})]}),u("div",{className:"ds-header-actions",children:[i("button",{type:"button",className:"ds-btn ds-btn-ghost","aria-pressed":t,onClick:a,children:"Settings"}),o]})]})}function oo({onCancel:e,onConfirm:t}){return u("div",{className:"ds-overwrite-banner",role:"alertdialog","aria-label":"Confirm overwrite studio draft",children:[i("span",{children:"Replace your current Studio draft with this history entry?"}),u("div",{className:"ds-overwrite-actions",children:[i("button",{type:"button",className:"ds-btn",onClick:e,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:t,children:"Replace Draft"})]})]})}function ro({pluginId:e,headerActions:t,reenablingProjectTab:n,reenableError:o,onReenable:r}){return u("div",{className:"ds-container",children:[i("style",{children:Oe}),u("header",{className:"ds-header",children:[i("div",{className:"ds-header-left",children:i(to,{showProjectBadge:!0})}),t?i("div",{className:"ds-header-actions",children:t}):null]}),i("div",{className:"ds-empty-state","data-testid":"ds-project-hidden-notice",children:u("div",{className:"ds-empty-card",children:[i("div",{className:"ds-empty-icon",children:i(Ci,{})}),i("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is hidden in projects"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:"You disabled the project tab in Draft Studio plugin settings. Re-enable it anytime to use project-scoped drafts here."}),o?i("div",{role:"alert",style:{fontSize:11,color:"var(--ds-danger)"},children:o}):null,e?i("button",{type:"button",className:"ds-btn ds-btn-primary",disabled:n,onClick:r,children:n?"Enabling\u2026":"Enable Draft Studio in Projects"}):null]})})]})}function Ai(e,t){return e==="system"?"Uses host Zana voice transcription without an API key.":e==="local-whisper"?"Transcribes on this device. Manage runtime and models in Settings.":t?`Using direct ${e==="openai"?"OpenAI Whisper":"Google Gemini"}.`:"Requires an API key in Zana Settings."}function io(e,t,n,o){if(e.currentTarget.disabled||t.length===0)return;let r=null;if(e.key==="ArrowRight"||e.key==="ArrowDown"?r=(n+1)%t.length:e.key==="ArrowLeft"||e.key==="ArrowUp"?r=(n-1+t.length)%t.length:e.key==="Home"?r=0:e.key==="End"&&(r=t.length-1),r===null)return;e.preventDefault(),o(t[r].id),e.currentTarget.parentElement?.querySelectorAll('[role="radio"]')?.[r]?.focus()}function Di({sttProvider:e,sttModel:t,sttKeyConfigured:n,visibleSttOptions:o,isCurrentSttAvailable:r,isStarting:a,isRecording:d,isTranscribing:s,recordingSeconds:l,audioLevel:c,onToggleDictation:p,onSttProviderChange:m,onSttModelChange:f}){let b=Zn[e]??e,w=s?"Transcribing\u2026":a?"Starting\u2026":d?Bt(l):b;return u("div",{className:"ds-ins-section",children:[u("div",{className:"ds-ins-label-row",children:[i("span",{className:"ds-ins-label",children:"Voice dictation"}),i("span",{className:"ds-ins-substatus",children:w})]}),u("div",{className:"ds-voice-card",children:[u("button",{type:"button",className:`ds-mic-trigger ${d?"live":""}`,onClick:p,disabled:s||a,"aria-label":s?"Transcribing audio":a?"Starting dictation":d?"Stop dictation":"Start dictation",title:s?"Transcribing...":a?"Starting...":d?"Stop dictation":`Dictate (${b})`,children:[s||a?i("span",{className:"ds-spin","aria-hidden":"true",children:"\u25CC"}):d?i(eo,{}):i(ut,{}),i("span",{children:s?"Transcribing\u2026":a?"Starting\u2026":d?"Stop dictation":"Start dictation"})]}),d?u("div",{className:"ds-recline","aria-live":"polite",children:[i("span",{children:Bt(l)}),i("div",{className:"ds-meter-bar",children:i("div",{className:"ds-meter-fill",style:{width:`${Math.min(100,(c??.1)*100)}%`}})}),u("span",{children:["Listening \u2014 ",b]})]}):s?i("div",{className:"ds-transcribing-line","aria-live":"polite",children:u("span",{children:["Transcribing audio with ",b,"..."]})}):null,u("div",{className:"ds-field-group",children:[i("label",{htmlFor:"ds-stt-provider-select",className:"ds-field-label",children:"Speech Provider"}),u("select",{id:"ds-stt-provider-select",className:"ds-select","aria-label":"Speech-to-text provider",value:r?e:"",onChange:S=>m(S.target.value),disabled:a||d||s,children:[r?null:i("option",{value:"",disabled:!0,hidden:!0,children:`${b} (Not configured)`}),o.map(S=>i("option",{value:S.id,children:S.label},S.id))]})]}),ne(e)&&r?u("div",{className:"ds-field-group",children:[i("label",{htmlFor:"ds-stt-model-input",className:"ds-field-label",children:"Speech Model (Optional)"}),i("input",{id:"ds-stt-model-input",className:"ds-select","aria-label":"Speech-to-text model",placeholder:"Provider default",value:t,onChange:S=>f(S.target.value),disabled:a||d||s})]}):null,i("div",{className:"ds-popover-hint",children:Ai(e,n)})]})]})}function Mi({selectedPresetId:e,isRefining:t,onSelectPreset:n}){let o=dt.some(r=>r.id===e);return u("div",{className:"ds-ins-section",children:[i("span",{className:"ds-ins-label",id:"ds-transform-label",children:"Transform"}),i("div",{className:"ds-preset-list",role:"radiogroup","aria-labelledby":"ds-transform-label",children:dt.map((r,a)=>{let d=e===r.id;return u("button",{type:"button",role:"radio","aria-checked":d,tabIndex:d||!o&&a===0?0:-1,className:`ds-preset-card${d?" active":""}`,onClick:()=>n(r.id),onKeyDown:s=>io(s,dt,a,n),disabled:t,children:[i("span",{className:"ds-preset-icon","aria-hidden":"true",children:r.icon}),u("span",{children:[i("div",{className:"ds-preset-title",children:r.title}),i("div",{className:"ds-preset-desc",children:r.desc})]})]},r.id)})})]})}function so({labelId:e,label:t,options:n,selectedId:o,disabled:r,onSelect:a}){let d=n.some(s=>s.id===o);return u("div",{className:"ds-ins-section",children:[i("span",{className:"ds-ins-label",id:e,children:t}),i("div",{className:"ds-tone-grid",role:"radiogroup","aria-labelledby":e,children:n.map((s,l)=>{let c=o===s.id;return i("button",{type:"button",role:"radio","aria-checked":c,tabIndex:c||!d&&l===0?0:-1,className:`ds-tone-chip${c?" active":""}`,onClick:()=>a(s.id),onKeyDown:p=>io(p,n,l,a),disabled:r,title:s.desc,children:s.label},s.id)})})]})}function ki({selectedPromptStyle:e,isRefining:t,onSelectPromptStyle:n}){return i(so,{labelId:"ds-prompt-style-label",label:"Prompt style",options:te,selectedId:e,disabled:t,onSelect:n})}function Ni({selectedPresetId:e,selectedToneId:t,selectedPromptStyle:n,targetLanguage:o,customPrompt:r,customPromptInputRef:a,isRefining:d,onSelectTone:s,onSelectPromptStyle:l,onTargetLanguageChange:c,onCustomPromptChange:p}){return e===T.improve?i(so,{labelId:"ds-tone-label",label:"Tone",options:ee,selectedId:t,disabled:d,onSelect:s}):e===T.prompt?i(ki,{selectedPromptStyle:n,isRefining:d,onSelectPromptStyle:l}):e===T.translate?u("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-translate-lang-select",className:"ds-ins-label",children:"Target language"}),i("select",{id:"ds-translate-lang-select",className:"ds-select","aria-label":"Target language",value:o,onChange:m=>c(m.target.value),disabled:d,children:Mt.map(m=>i("option",{value:m.code,children:m.label},m.code))})]}):e===T.custom?u("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-custom-prompt-input",className:"ds-ins-label",children:"Instructions"}),i("textarea",{id:"ds-custom-prompt-input",ref:a,rows:3,className:"ds-custom-prompt-input","aria-label":"Custom instructions",placeholder:"Describe how to transform this draft...",value:r,onChange:m=>p(m.target.value),disabled:d})]}):null}function Li({providerOptions:e,selectedGroupedModelValue:t,hasAnyModels:n,isRefining:o,isLoadingModels:r,lastUsedModel:a,autoCleanupEnabled:d,activeModelSummary:s,onModelChange:l,onRefreshModels:c,onToggleAutoCleanup:p}){return u("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-model-select",className:"ds-ins-label",children:"Model"}),u("div",{className:"ds-model-row",title:a?`Last refined: ${a}`:void 0,children:[i("select",{id:"ds-model-select",className:"ds-select","aria-label":"Refinement model",value:t,onChange:m=>l(m.target.value),disabled:o||!n,children:n?e.filter(m=>m.models.length>0).map(m=>i("optgroup",{label:`${m.displayName}${m.isComposerMatch?" \u2605":""}`,children:m.models.map(f=>u("option",{value:je(m.id,f.key||f.id),children:[f.label,f.isComposerMatch?" \u2605":""]},je(m.id,f.key||f.id)))},m.id)):i("option",{value:"",children:"No models available"})}),i("button",{type:"button",className:"ds-refresh-btn",onClick:c,disabled:r||o,"aria-label":"Refresh models",title:r?"Refreshing models...":"Refresh models",children:r?"\u2026":"\u21BB"})]}),u("label",{className:"ds-autoclean-toggle",children:[i("input",{type:"checkbox","aria-label":"Auto-cleanup mic dictations",checked:d,onChange:m=>p(m.target.checked)}),i("span",{children:d&&s?`Auto-cleanup mic dictations (${s})`:"Auto-cleanup mic dictations"})]})]})}function ao(e){let t=e.selectedPresetId===T.translate?"Translate draft into the selected language":e.selectedPresetId===T.prompt?"Turn draft into a ready-to-use AI prompt (Ctrl+Enter)":"Transform draft (Ctrl+Enter)";return u("aside",{className:"ds-inspector","aria-label":"Studio Controls",children:[u("div",{className:"ds-inspector-scroll",children:[i(Di,{sttProvider:e.sttProvider,sttModel:e.sttModel,sttKeyConfigured:e.sttKeyConfigured,visibleSttOptions:e.visibleSttOptions,isCurrentSttAvailable:e.isCurrentSttAvailable,isStarting:e.isStarting,isRecording:e.isRecording,isTranscribing:e.isTranscribing,recordingSeconds:e.recordingSeconds,audioLevel:e.audioLevel,onToggleDictation:e.onToggleDictation,onSttProviderChange:e.onSttProviderChange,onSttModelChange:e.onSttModelChange}),i(Mi,{selectedPresetId:e.selectedPresetId,isRefining:e.isRefining,onSelectPreset:e.onSelectPreset}),i(Ni,{selectedPresetId:e.selectedPresetId,selectedToneId:e.selectedToneId,selectedPromptStyle:e.selectedPromptStyle,targetLanguage:e.targetLanguage,customPrompt:e.customPrompt,customPromptInputRef:e.customPromptInputRef,isRefining:e.isRefining,onSelectTone:e.onSelectTone,onSelectPromptStyle:e.onSelectPromptStyle,onTargetLanguageChange:e.onTargetLanguageChange,onCustomPromptChange:e.onCustomPromptChange}),i(Li,{providerOptions:e.providerOptions,selectedGroupedModelValue:e.selectedGroupedModelValue,hasAnyModels:e.hasAnyModels,isRefining:e.isRefining,isLoadingModels:e.isLoadingModels,lastUsedModel:e.lastUsedModel,autoCleanupEnabled:e.autoCleanupEnabled,activeModelSummary:e.activeModelSummary,onModelChange:e.onModelChange,onRefreshModels:e.onRefreshModels,onToggleAutoCleanup:e.onToggleAutoCleanup})]}),u("div",{className:"ds-inspector-foot",children:[u("button",{type:"button",className:`ds-btn ds-btn-primary ds-run-btn${e.isRefining?" is-loading":""}`,onClick:e.onRefine,disabled:!e.canRefine,"aria-busy":e.isRefining||void 0,title:t,children:[e.isRefining?i("span",{className:"ds-run-spinner","aria-hidden":"true"}):null,i("span",{children:Ht(e.selectedPresetId,e.isRefining)}),e.isRefining?null:i("kbd",{className:"ds-kbd",children:"Ctrl \u21B5"})]}),i("button",{type:"button",className:"ds-btn ds-btn-insert",onClick:e.onInsertIntoComposer,disabled:!e.hasInputOrOutput,title:"Append current text directly into Zana Composer",children:e.hasOutput?"Insert result into composer":"Insert draft into composer"})]})]})}function lo({dictationError:e,showMissingKeyBanner:t,modelErrorMessage:n,sttProvider:o,onSwitchToSystemStt:r}){return!e&&!t&&!n?null:u("div",{className:"ds-banner-stack",children:[e?u("div",{className:"ds-banner ds-banner-error",role:"alert",children:[i("span",{children:e}),ne(o)?i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Switch to System (Zana Voice)"}):null]}):null,t?u("div",{className:"ds-banner ds-banner-warn",role:"status",children:[u("span",{children:["API key required for direct ",o==="openai"?"OpenAI Whisper":"Google Gemini"," speech-to-text. Add it in Zana Settings or switch to Zana Voice."]}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Switch to System (Zana Voice)"})]}):null,n?i("div",{className:"ds-banner ds-banner-warn",role:"status",children:i("span",{children:n})}):null]})}function zt({insertNotice:e,statusNotice:t,idleText:n="Ready",className:o="ds-panel-foot"}){return u("footer",{className:o,children:[i("span",{className:"ds-foot-status",children:e?i("span",{className:"ds-notice-success",role:"status",children:e}):t?i("span",{className:"ds-notice",role:"status",children:t}):n}),i("span",{className:"ds-foot-hint",children:"Right-click selection to copy"})]})}function co({inputText:e,isCopiedInput:t,textareaRef:n,onChange:o,onPaste:r,onCopy:a,onClear:d,onContextMenu:s}){let l=N(()=>Vt(e),[e]);return u("section",{className:"ds-panel ds-panel-draft","aria-labelledby":"ds-draft-heading",children:[u("div",{className:"ds-panel-head",children:[u("div",{className:"ds-panel-title-group",children:[i("span",{className:"ds-panel-dot","aria-hidden":"true"}),i("h2",{id:"ds-draft-heading",className:"ds-pane-title",children:"Draft"}),i("span",{className:"ds-word-pill",children:l})]}),u("div",{className:"ds-pane-actions",children:[i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:r,title:"Paste from clipboard into draft","aria-label":"Paste into input draft",children:"Paste"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:a,disabled:!e,title:"Copy draft","aria-label":"Copy raw input",children:t?"Copied":"Copy"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Clear draft","aria-label":"Clear draft",children:"Clear"})]})]}),i("textarea",{ref:n,className:"ds-textarea ds-draft-textarea",placeholder:"Type, paste, or dictate from the panel on the right...",value:e,onChange:c=>o(c.target.value),onContextMenu:s,"aria-label":"Raw Input Text"})]})}function _i({diffTokens:e,onContextMenu:t}){return i("div",{className:"ds-output-view","aria-label":"Refined output diff",onContextMenu:t,children:e.map((n,o)=>i("span",{className:n.type==="added"?"ds-diff-added":n.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:n.text},o))})}function Oi({outputText:e,wordCount:t,showDiff:n,isCopiedOutput:o,onSetShowDiff:r,onReplaceInput:a,onCopy:d,onClear:s}){return u("div",{className:"ds-panel-head",children:[u("div",{className:"ds-panel-title-group",children:[i("span",{className:"ds-panel-dot","aria-hidden":"true"}),i("h2",{id:"ds-result-heading",className:"ds-pane-title",children:"Result"}),i("span",{className:"ds-word-pill",children:t})]}),u("div",{className:"ds-pane-actions",children:[u("span",{className:"ds-seg",role:"group","aria-label":"Result view",children:[i("button",{type:"button","aria-pressed":!n,onClick:()=>r(!1),children:"Clean"}),i("button",{type:"button","aria-pressed":n,disabled:!e,onClick:()=>r(!0),children:"Changes"})]}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:a,disabled:!e,title:"Move result into draft for another pass",children:"Use as draft"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Copy result","aria-label":"Copy refined output",children:o?"Copied":"Copy"}),e?i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,title:"Clear result","aria-label":"Clear result",children:"Clear"}):null]})]})}function Hi({outputText:e,showDiff:t,diffTokens:n,onChange:o,onContextMenu:r}){return t&&e?i(_i,{diffTokens:n,onContextMenu:r}):i("textarea",{className:"ds-textarea ds-result-textarea",placeholder:"Your improved, structured, translated text or AI prompt will appear here...",value:e,onChange:a=>o(a.target.value),onContextMenu:r,"aria-label":"Refined output"})}function uo(e){let t=N(()=>Vt(e.outputText),[e.outputText]);return u("section",{className:"ds-panel ds-panel-result","aria-labelledby":"ds-result-heading",children:[i(Oi,{outputText:e.outputText,wordCount:t,showDiff:e.showDiff,isCopiedOutput:e.isCopiedOutput,onSetShowDiff:e.onSetShowDiff,onReplaceInput:e.onReplaceInput,onCopy:e.onCopy,onClear:e.onClear}),i(Hi,{outputText:e.outputText,showDiff:e.showDiff,diffTokens:e.diffTokens,onChange:e.onChange,onContextMenu:e.onContextMenu}),i(zt,{insertNotice:e.insertNotice,statusNotice:e.statusNotice,idleText:e.lastUsedModel?`Last refined \xB7 ${e.lastUsedModel}`:"Ready"})]})}var ji=500,Fi=5e3;function $t(e){return e>=1e3**3?`${(e/1e3**3).toFixed(1)} GB`:`${Math.round(e/1e3**2)} MB`}function Ui(e){return e.runtime.status==="installing"||e.server.state==="starting"||e.models.some(t=>t.status==="downloading")}function Vi(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function Bi(e){let[t,n]=g(null),[o,r]=g(null),[a,d]=g(null),s=x(!0),l=h(f=>{if(s.current){if(!Vi(f)){r("Local Whisper returned an unexpected response.");return}f.state&&n(f.state),r(f.ok?null:f.message)}},[]),c=h(()=>e.call(Z.state).then(l,()=>s.current&&r("Could not load Local Whisper status.")),[e,l]),p=h(async(f,b,w)=>{d(f);try{l(await e.call(b,w))}catch{s.current&&r("Local Whisper request failed. Try again.")}finally{s.current&&d(null)}},[e,l]);R(()=>(s.current=!0,c(),()=>{s.current=!1}),[c]);let m=t?Ui(t):!1;return R(()=>{let f=setInterval(()=>void c(),m?ji:Fi);return()=>clearInterval(f)},[m,c]),{state:t,error:o,pending:a,run:p}}function Gt({tone:e}){return i("span",{"aria-hidden":"true",style:{width:9,height:9,borderRadius:"50%",marginTop:4,flex:"none",background:{ok:"var(--ds-success)",warn:"var(--ds-warn)",err:"var(--ds-danger)",busy:"var(--ds-accent)",idle:"var(--ds-text-muted)"}[e]}})}function po({value:e,label:t}){let n=Math.round(e*100);return i("div",{role:"progressbar","aria-label":t,"aria-valuenow":n,"aria-valuemin":0,"aria-valuemax":100,style:{height:5,minWidth:80,background:"var(--ds-bg-hover)",borderRadius:3,overflow:"hidden"},children:i("div",{style:{width:`${n}%`,height:"100%",background:"var(--ds-accent)"}})})}var pt={display:"flex",gap:10,alignItems:"flex-start",padding:"10px 12px",borderRadius:6,border:"1px solid var(--ds-border)"},ue={color:"var(--ds-text-muted)",fontSize:11};function zi(e){let{runtime:t,server:n,activeModelId:o}=e;return t.status==="not-installed"?{tone:"idle",title:"Runtime not installed",detail:`whisper.cpp ${t.version} \xB7 requires ${t.requirements.join(", ")||"no extra components"}`,action:{label:"Install runtime",method:Z.installRuntime,primary:!0}}:t.status==="installing"?{tone:"busy",title:`Installing runtime\u2026 ${Math.round((t.progress??0)*100)}%`,detail:"Verifying the download as it arrives.",action:{label:"Cancel",method:Z.cancelRuntimeInstall}}:n.state==="running"?{tone:"ok",title:"Running",detail:`Model ${n.modelId} \xB7 on this device (127.0.0.1) \xB7 managed by Draft Studio`,action:{label:"Stop",method:Z.stop}}:n.state==="starting"?{tone:"busy",title:"Starting\u2026",detail:`Loading model ${n.modelId}.`}:n.state==="crashed"?{tone:"err",title:"Stopped unexpectedly",detail:`Exit code ${n.exitCode??"unknown"}. Logs contain no audio or transcripts.`,action:{label:"Restart",method:Z.start,primary:!0}}:o?{tone:"warn",title:"Stopped",detail:"Starts automatically when you dictate.",action:{label:"Start",method:Z.start}}:{tone:"warn",title:"Runtime installed",detail:"Download a model below and choose Use to start."}}function $i({model:e,state:t,pending:n,onRun:o}){let r=t.activeModelId===e.id,a=t.runtime.status==="installed"&&!r,d=p=>`${p}:${e.id}`,s={modelId:e.id},l=null,c;return e.status==="downloading"?(l=u(F,{children:[i(po,{value:e.progress??0,label:`Downloading ${e.label}`}),u("span",{style:ue,children:[Math.round((e.progress??0)*100),"% of ",$t(e.sizeBytes)]})]}),c=i("button",{type:"button",className:"ds-btn",onClick:()=>o(d("cancel"),Z.cancelModelDownload,s),children:"Cancel"})):e.status==="available"?c=u("button",{type:"button",className:"ds-btn",disabled:n===d("download"),onClick:()=>o(d("download"),Z.downloadModel,s),children:["Download ",$t(e.sizeBytes)]}):(l=r?i("span",{className:"ds-tag",children:"Active"}):n===d("use")?i("span",{className:"ds-tag",children:"Loading\u2026"}):i("span",{className:"ds-tag",children:"Installed"}),c=u(F,{children:[a&&i("button",{type:"button",className:"ds-btn",disabled:n!==null,onClick:()=>o(d("use"),Z.selectModel,s),children:"Use"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:r||n!==null,title:r?"Choose another model before removing this one":void 0,"aria-label":`Remove ${e.label}`,onClick:()=>o(d("remove"),Z.removeModel,s),children:"Remove"})]})),u("tr",{style:r?{background:"color-mix(in srgb, var(--ds-accent) 10%, transparent)"}:void 0,children:[u("td",{style:{padding:"8px 6px"},children:[i("strong",{children:e.label})," ",e.recommended&&i("span",{className:"ds-tag",children:"Recommended"})]}),u("td",{style:{padding:"8px 6px",...ue},children:[$t(e.sizeBytes)," disk",e.memoryEstimate?u(F,{children:[i("br",{}),e.memoryEstimate," RAM"]}):null]}),i("td",{style:{padding:"8px 6px"},children:i("div",{style:{display:"flex",flexDirection:"column",gap:4},children:l})}),i("td",{style:{padding:"8px 6px",textAlign:"right",whiteSpace:"nowrap"},children:i("div",{style:{display:"inline-flex",gap:6},children:c})})]})}function Gi(e,t){let n=e==="local-whisper";return n&&t==="none"?{offline:!0,text:"Audio and text stay on this device."}:n?{offline:!1,text:"Audio stays on this device. Cleanup sends the transcript to your selected cleanup model."}:{offline:!1,text:"Audio leaves this device for transcription."}}function mo({rpc:e,sttProvider:t,llmProvider:n,onApplyPreset:o,onReadyChange:r}){let{state:a,error:d,pending:s,run:l}=Bi(e),c=Gi(t,n),p=!!(a?.platform.supported&&a.runtime.status==="installed"&&a.activeModelId!==null),m=x(null),f=x(r);return f.current=r,R(()=>{a&&(m.current!==null&&m.current!==p&&f.current?.(p),m.current=p)},[a,p]),u("section",{className:"ds-pane",style:{flex:"none"},"aria-labelledby":"ds-lw-title",children:[u("div",{className:"ds-pane-header",children:[i("h2",{id:"ds-lw-title",className:"ds-pane-title",style:{margin:0},children:"Local Whisper"}),i("span",{className:"ds-tag",children:a?a.platform.supported?p?"Ready":"Not set up":"Unavailable":"Loading\u2026"})]}),u("div",{style:{display:"flex",flexDirection:"column",gap:14,padding:14},children:[i("p",{style:{...ue,margin:0},children:"Transcribe on this device. Audio is never sent anywhere when Local Whisper is the speech provider."}),(d||a?.lastError)&&i("div",{role:"alert",style:{...pt,borderColor:"var(--ds-danger)",color:"var(--ds-danger)",fontSize:12},children:d??a?.lastError?.message}),a&&!a.platform.supported&&u("div",{style:pt,children:[i(Gt,{tone:"err"}),u("div",{children:[i("strong",{children:"Not available on this computer"}),i("div",{style:ue,children:a.platform.message})]})]}),a?.platform.supported&&i(Yi,{state:a,pending:s,onRun:l}),a?.platform.supported&&u("div",{children:[u("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"baseline"},children:[i("span",{className:"ds-field-label",children:"Models \xB7 multilingual"}),i("span",{style:ue,children:"Stored in this computer's app data"})]}),u("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:12},children:[i("thead",{children:i("tr",{children:["Model","Size","Status",""].map(b=>i("th",{style:{textAlign:"left",...ue,fontWeight:600,padding:"4px 6px"},children:b},b))})}),i("tbody",{children:a.models.map(b=>i($i,{model:b,state:a,pending:s,onRun:l},b.id))})]})]}),u("div",{style:pt,children:[i(Gt,{tone:c.offline?"ok":"warn"}),u("div",{style:{flex:1},children:[i("strong",{children:c.offline?"Fully offline":"Not fully offline"}),i("div",{style:ue,children:c.text})]}),!c.offline&&i("button",{type:"button",className:"ds-btn",onClick:()=>o({sttProvider:"local-whisper",llmProvider:"none"}),children:"Use offline preset"})]})]})]})}function Yi({state:e,pending:t,onRun:n}){let o=zi(e);return u("div",{style:pt,"aria-live":"polite",children:[i(Gt,{tone:o.tone}),u("div",{style:{flex:1,minWidth:0},children:[i("strong",{children:o.title}),i("div",{style:ue,children:o.detail}),e.runtime.status==="installing"&&i("div",{style:{marginTop:6},children:i(po,{value:e.runtime.progress??0,label:"Installing runtime"})})]}),o.action&&i("button",{type:"button",className:o.action.primary?"ds-btn ds-btn-primary":"ds-btn",disabled:t==="runtime",onClick:()=>n("runtime",o.action.method),children:o.action.label})]})}function Wi({statusMessage:e}){return u("div",{className:"ds-vis-header",children:[u("div",{children:[i("h3",{id:"ds-visibility-heading",className:"ds-vis-title",children:"Where Draft Studio Appears"}),i("p",{className:"ds-vis-subtitle",children:"Control whether Draft Studio appears inside Projects and in chat composers."})]}),i("div",{className:"ds-vis-status-slot",children:e?i("span",{role:"status",className:"ds-vis-status",children:e}):null})]})}function fo({labelId:e,title:t,helpText:n,checked:o,disabled:r,onToggle:a}){return u("div",{className:"ds-toggle-card",children:[u("div",{className:"ds-toggle-copy",children:[i("span",{id:e,className:"ds-toggle-title",children:t}),i("small",{className:"ds-vis-help",children:n})]}),i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":o,"aria-labelledby":e,disabled:r,onClick:a})]})}function mt(e){X();let t=Pe(),[n,o]=g(!1),[r,a]=g(null),[d,s]=g(null),l=async c=>{o(!0),s(null),a("Saving\u2026");try{await Je(Re,c),a("Saved")}catch(p){a(null),s(p instanceof Error?p.message:"Could not update visibility settings.")}finally{o(!1)}};return u("section",{className:"ds-vis-section","aria-labelledby":"ds-visibility-heading",children:[i(Wi,{statusMessage:r}),d?i("div",{role:"alert",className:"ds-vis-error",children:d}):null,u("div",{className:"ds-vis-controls",children:[i(fo,{labelId:"ds-vis-projects-label",title:"Draft Studio tab in projects",helpText:"Display a dedicated Draft Studio tab inside each project with project-scoped drafts.",checked:t.showInProjects,disabled:n,onToggle:()=>void l({showInProjects:!t.showInProjects})}),i(fo,{labelId:"ds-vis-mic-label",title:"Composer mic button",helpText:"Show the voice dictation mic button inside chat composers.",checked:t.composerMicEnabled,disabled:n,onToggle:()=>void l({composerMicEnabled:!t.composerMicEnabled})})]}),u("p",{className:"ds-vis-note",children:["Tip: You can hide or reorder the global ",i("strong",{children:"Draft Studio"})," item in Zana\u2019s left sidebar using Zana\u2019s sidebar customize menu."]})]})}function Yt(e){if(typeof e!="string")return[];let t=new Set,n=/[,\n]/;for(let o of e.split(n)){let r=o.trim().slice(0,80);if(r&&t.add(r),t.size>=200)break}return[...t]}function go(e,t){let n=Yt(t);if(n.length===0)return[...e];let o=new Set(e),r=[...e];for(let a of n){if(r.length>=200)break;o.has(a)||(o.add(a),r.push(a))}return r}function Wt(e){return e.join(`
`)}var bo=[100,500,2e3,0],vo=[30,90,365,0];function Ki(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function ho(e,t,n){let o=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;if(!Number.isFinite(o)||o<0)return t;let r=Math.round(o);return Math.min(n,r)}function qi(e){return ho(e,500,5e4)}function Zi(e){return ho(e,90,3650)}function yo(e){let t=e??{};return{historyEnabled:Ki(t.historyEnabled),historyMaxEntries:qi(t.historyMaxEntries),historyMaxDays:Zi(t.historyMaxDays)}}function So(){if(!(typeof navigator>"u"))return navigator.mediaDevices}function Xi(e){return e.replace(/^default\s*[-–:]\s*/i,"").trim()}function wo(e){let t=e instanceof Error?e.name:"";return t==="NotAllowedError"||t==="SecurityError"}function xo(e){let t=e.filter(s=>s.kind==="audioinput"),n=t.some(s=>!!s.label?.trim()),o=null,r=[],a=new Set,d=1;for(let s of t){let l=s.label?.trim()??"";if(s.deviceId===U){l&&(o=Xi(l)||l);continue}!s.deviceId||a.has(s.deviceId)||(a.add(s.deviceId),r.push({deviceId:s.deviceId,label:l||`Microphone ${d}`,isDefault:!1}),d++)}return{devices:r,defaultDeviceLabel:o,labelsAvailable:n}}async function Ji(e){if(!e.getUserMedia||!e.enumerateDevices)return{ok:!1,permissionDenied:!1};try{return(await e.getUserMedia({audio:!0})).getTracks().forEach(n=>n.stop()),{ok:!0,rawDevices:await e.enumerateDevices()}}catch(t){return wo(t)?{ok:!1,permissionDenied:!0}:(console.warn("Draft Studio failed to refresh audio input devices",t),{ok:!1,permissionDenied:!1})}}async function Io(e={}){let t=e.mediaDevices??So();if(!t?.enumerateDevices)return{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:!1,supported:!1,error:null};let n;try{n=await t.enumerateDevices()}catch(a){return console.warn("Draft Studio failed to enumerate audio input devices",a),{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:wo(a),supported:!0,error:"Could not list microphones. Using System default."}}let o=xo(n),r=!1;if(e.requestPermissionIfUnlabeled&&!o.labelsAvailable){let a=await Ji(t);a.ok?o=xo(a.rawDevices):r=a.permissionDenied}return{...o,permissionDenied:r,supported:!0,error:null}}function To(e,t=So()){if(!t?.addEventListener||!t?.removeEventListener)return()=>{};let n=()=>e();return t.addEventListener("devicechange",n),()=>t.removeEventListener?.("devicechange",n)}function Ro(){let[e,t]=g([]),[n,o]=g(null),[r,a]=g(!0),[d,s]=g(!1),[l,c]=g(null),[p,m]=g(!1),f=x(!0),b=x(0),w=h(async(v=!1)=>{let S=++b.current;f.current&&m(!0);try{let I=await Io({requestPermissionIfUnlabeled:v});if(!f.current||b.current!==S)return;t(I.devices),o(I.defaultDeviceLabel),a(I.labelsAvailable),s(I.permissionDenied),c(I.error)}catch(I){if(console.warn("Draft Studio audio device lookup failed",I),!f.current||b.current!==S)return;t([]),c("Could not list microphones. Using System default.")}finally{f.current&&b.current===S&&m(!1)}},[]);return R(()=>{f.current=!0,w(!1);let v=To(()=>{w(!1)});return()=>{f.current=!1,b.current++,v()}},[w]),{devices:e,defaultDeviceLabel:n,labelsAvailable:r,permissionDenied:d,error:l,isRefreshing:p,refresh:w}}var rs={"Voice & transcription":[{key:"sttProvider",label:"Speech-to-text provider",options:["system","google-gemini","openai","local-whisper"],help:"Only configured speech providers are shown. Add API keys in Zana\u2019s Draft Studio plugin settings or set up Local Whisper below."},{key:"inputLanguage",label:"Input language",options:tt.map(e=>e.code),help:"Spoken language for transcription, or Detect automatically."},{key:"dictionary",label:"Personal dictionary",help:"Add specific names, acronyms, or technical terms to guarantee accurate spelling."}],"Draft Studio":[{key:"tone",label:"Cleanup tone",options:[...yn],help:"Fixes grammar and clarity in the original language without extending text length."},{key:"customPrompt",label:"Custom cleanup instructions",multiline:!0}],Connections:[]},qt={sttProvider:"system",inputLanguage:"auto",tone:"standard"},Eo={...Object.fromEntries(tt.map(e=>[e.code,e.label])),standard:"Standard (Fix & clarify)",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom",system:"Zana voice",none:"Off",assistant:"Zana assistant",openai:"OpenAI",anthropic:"Anthropic",google:"Google AI","google-gemini":"Google Gemini","local-whisper":"Local Whisper (on this device)"};function is(e,t,n){return e.error?{warn:!0,text:e.error}:e.permissionDenied?{warn:!0,text:"Microphone permission denied. Allow microphone access in system settings to see device names."}:t.micDeviceId!==U&&!n?{warn:!0,text:"Selected microphone is currently disconnected. Recording will fall back to System default until reconnected."}:!e.labelsAvailable&&e.devices.length>0?{warn:!1,text:"Device names are hidden until microphone access is granted. Click Refresh to detect names."}:t.micDeviceId===U?{warn:!1,text:"Uses your OS default input device. Saved selection applies to Draft Studio and Composer dictation."}:{warn:!1,text:`Using ${n?.label??(t.micLabel||t.micDeviceId)}. Saved until you choose another mic.`}}function ss({prefs:e,audio:t,onSelect:n}){let o=t.devices.find(l=>l.deviceId===e.micDeviceId),r=e.micDeviceId!==U&&!o,a=is(t,e,o),d=t.defaultDeviceLabel?`System default (${t.defaultDeviceLabel})`:"System default",s=l=>{if(l===U){n(U,"");return}let c=t.devices.find(p=>p.deviceId===l);n(l,c?.label??e.micLabel)};return u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-mic-select",className:"ds-settings-row-label",children:"Input microphone"}),u("div",{className:"ds-audio-status",role:t.error?"alert":void 0,children:[i("span",{className:`ds-audio-dot ${a.warn?"warn":""}`,"aria-hidden":"true"}),i("span",{children:a.text})]})]}),i("div",{className:"ds-settings-row-control",children:u("div",{className:"ds-mic-row",children:[u("select",{id:"ds-mic-select","aria-label":"Input microphone",className:"ds-select",value:e.micDeviceId,onChange:l=>s(l.target.value),children:[i("option",{value:U,children:d}),t.devices.map(l=>i("option",{value:l.deviceId,children:l.label},l.deviceId)),r&&i("option",{value:e.micDeviceId,children:`${e.micLabel||e.micDeviceId} (Disconnected)`})]}),i("button",{type:"button",className:"ds-btn",onClick:()=>void t.refresh(!0),disabled:t.isRefreshing,"aria-label":"Refresh microphones",title:"Refresh connected audio input devices",children:t.isRefreshing?"Refreshing\u2026":"\u21BB Refresh"})]})})]})}function as({prefs:e,onToggle:t,onVolumeChange:n}){let o=()=>{e.soundCuesEnabled&&z("start",{enabled:!0,volume:e.soundCuesVolume})};return u(F,{children:[u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-sound-cues-label",className:"ds-settings-row-label",children:"Sound cues & chimes"}),i("small",{className:"ds-settings-row-help",children:"Play a subtle chime when dictation starts, finishes, or encounters an error."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e.soundCuesEnabled,"aria-labelledby":"ds-sound-cues-label",onClick:t})})]}),u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-chime-volume",className:"ds-settings-row-label",children:"Chime volume"}),i("small",{className:"ds-settings-row-help",children:"Adjust playback volume for start, stop, and error cues."})]}),i("div",{className:`ds-settings-row-control ${e.soundCuesEnabled?"":"disabled"}`,children:u("div",{className:"ds-volume-controls",children:[i("input",{id:"ds-chime-volume",type:"range",className:"ds-volume-slider","aria-label":"Chime volume",min:0,max:100,step:5,value:e.soundCuesVolume,disabled:!e.soundCuesEnabled,onChange:r=>n(Number(r.target.value)),onPointerUp:o,onKeyUp:r=>{["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(r.key)&&o()}}),u("span",{className:"ds-volume-pct",children:[e.soundCuesVolume,"%"]}),i("button",{type:"button",className:"ds-btn",disabled:!e.soundCuesEnabled,onClick:o,children:"Test chime"})]})})]})]})}function ds({values:e,onSave:t}){let n=N(()=>re(e),[e]),o=Ro();return u("section",{id:"ds-sec-audio",className:"ds-settings-section","aria-labelledby":"ds-audio-feedback-title",children:[u("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-audio-feedback-title",className:"ds-settings-section-title",children:"Audio & Feedback"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>t({micDeviceId:U,micLabel:"",soundCuesEnabled:String(!0),soundCuesVolume:String(75)}),children:"Reset"})]}),i(ss,{prefs:n,audio:o,onSelect:(d,s)=>t({micDeviceId:d,micLabel:s})}),i(as,{prefs:n,onToggle:()=>{let d=!n.soundCuesEnabled;t({soundCuesEnabled:String(d)}),d&&z("start",{enabled:!0,volume:n.soundCuesVolume})},onVolumeChange:d=>t({soundCuesVolume:String(d)})})]})}function ls(e){return e===0?"Unlimited":`${e.toLocaleString()} entries`}function cs(e){return e===0?"Forever":e===365?"1 year":`${e} days`}function Co(e,t){return e.includes(t)?[...e]:[...e,t]}function us({enabled:e,onToggle:t}){return u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-history-enabled-label",className:"ds-settings-row-label",children:"Save activity history"}),i("small",{className:"ds-settings-row-help",children:"Store text and metadata from dictations and Draft Studio refinements locally. Audio recordings are never saved."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e,"aria-labelledby":"ds-history-enabled-label",onClick:t})})]})}function ps({prefs:e,onSave:t}){let n=N(()=>Co(bo,e.historyMaxEntries),[e.historyMaxEntries]),o=N(()=>Co(vo,e.historyMaxDays),[e.historyMaxDays]);return u(F,{children:[u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-history-max-entries",className:"ds-settings-row-label",children:"Maximum entries"}),i("small",{className:"ds-settings-row-help",children:"Starred entries are exempt from automatic pruning."})]}),i("div",{className:"ds-settings-row-control",children:i("select",{id:"ds-history-max-entries",className:"ds-select","aria-label":"Maximum history entries",value:String(e.historyMaxEntries),onChange:r=>t({historyMaxEntries:r.target.value}),children:n.map(r=>i("option",{value:String(r),children:ls(r)},r))})})]}),u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-history-max-days",className:"ds-settings-row-label",children:"Retention period"}),i("small",{className:"ds-settings-row-help",children:"Older non-starred entries are pruned automatically."})]}),i("div",{className:"ds-settings-row-control",children:i("select",{id:"ds-history-max-days",className:"ds-select","aria-label":"History retention period",value:String(e.historyMaxDays),onChange:r=>t({historyMaxDays:r.target.value}),children:o.map(r=>i("option",{value:String(r),children:cs(r)},r))})})]})]})}function ms({includeStarred:e,clearing:t,onIncludeStarredChange:n,onCancel:o,onConfirm:r}){return u("div",{role:"alertdialog","aria-label":"Confirm clear activity history",className:"ds-settings-confirm",children:[u("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[i("strong",{style:{fontSize:12},children:"Clear all activity history?"}),u("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[i("input",{type:"checkbox",checked:e,onChange:a=>n(a.target.checked)}),i("span",{children:"Also delete starred entries"})]})]}),u("div",{style:{display:"flex",gap:6},children:[i("button",{type:"button",className:"ds-btn",disabled:t,onClick:o,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:t,onClick:r,children:t?"Clearing\u2026":"Confirm clear"})]})]})}function fs({rpc:e}){let[t,n]=g(!1),[o,r]=g(!1),[a,d]=g(!1),[s,l]=g(null),c=async()=>{d(!0),l(null);try{let p=await e.call(Ge,{includeStarred:o});n(!1),r(!1),p?.ok?l(p.deletedCount===0?"No matching history entries to clear.":`Cleared ${p.deletedCount} history ${p.deletedCount===1?"entry":"entries"}.`):l("History storage is unavailable.")}catch{l("Could not clear history.")}finally{d(!1)}};return i("div",{className:`ds-settings-row ${t?"stacked":""}`,children:t?i(ms,{includeStarred:o,clearing:a,onIncludeStarredChange:r,onCancel:()=>n(!1),onConfirm:()=>void c()}):u(F,{children:[u("div",{className:"ds-settings-row-info",children:[i("span",{className:"ds-settings-row-label",children:"Clear history"}),i("small",{className:"ds-settings-row-help",children:"Remove stored dictation and refinement history from this machine."}),s?i("div",{role:"status",style:{fontSize:11.5,color:"var(--ds-text-muted)",marginTop:4},children:s}):null]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-btn ds-btn-danger",onClick:()=>{r(!1),n(!0)},children:"Clear history"})})]})})}function gs({rpc:e,values:t,onSave:n}){let o=N(()=>yo(t),[t]);return u("section",{id:"ds-sec-history",className:"ds-settings-section","aria-labelledby":"ds-history-privacy-title",children:[u("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-history-privacy-title",className:"ds-settings-section-title",children:"History & Privacy"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>n({historyEnabled:String(!0),historyMaxEntries:String(500),historyMaxDays:String(90)}),children:"Reset"})]}),i(us,{enabled:o.historyEnabled,onToggle:()=>n({historyEnabled:String(!o.historyEnabled)})}),i(ps,{prefs:o,onSave:n}),i(fs,{rpc:e})]})}function bs({terms:e,atLimit:t,onRemove:n,onClearAll:o}){return u(F,{children:[i("div",{className:"ds-dict-well",children:e.length>0?i("ul",{className:"ds-dict-pills","aria-label":"Dictionary terms",children:e.map(r=>u("li",{className:"ds-dict-pill",children:[i("span",{className:"ds-dict-pill-text",children:r}),i("button",{type:"button",className:"ds-dict-pill-remove",onClick:()=>n(r),"aria-label":`Remove ${r}`,title:`Remove ${r}`,children:"\xD7"})]},r))}):i("span",{className:"ds-dict-empty",children:"No terms added yet. Type a term above or paste a comma-separated list."})}),u("div",{className:"ds-dict-footer",children:[u("span",{className:"ds-dict-count",children:[e.length===1?"1 term active":`${e.length} terms active`,t?` (max ${200})`:""]}),i("button",{type:"button",className:"ds-btn ds-dict-clear-btn",onClick:o,disabled:e.length===0,children:"Clear all"})]})]})}function vs({label:e,help:t,value:n,resetSignal:o,onChange:r}){let[a,d]=g(""),s=N(()=>Yt(n),[n]),l=s.length>=200;R(()=>{o>0&&d("")},[o]);let c=()=>{let m=a.trim();if(!m||l)return;let f=go(s,m);d(""),f.length!==s.length&&r(Wt(f))};return u("div",{className:"ds-settings-row stacked",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-dictionary-input",className:"ds-settings-row-label",children:e}),t&&i("small",{className:"ds-settings-row-help",children:t})]}),u("div",{className:"ds-dict-container",children:[u("div",{className:"ds-dict-input-row",children:[i("input",{id:"ds-dictionary-input",type:"text",className:"ds-dict-input",value:a,onChange:m=>d(m.target.value),onKeyDown:m=>{m.key==="Enter"&&(m.preventDefault(),c())},onPaste:m=>{let f=m.clipboardData?.getData("text");if(!f||!/[\r\n]/.test(f))return;m.preventDefault();let b=m.currentTarget.selectionStart??a.length,w=m.currentTarget.selectionEnd??a.length;d(a.slice(0,b)+f.replace(/[\r\n]+/g,", ")+a.slice(w))},placeholder:"Type a term and press Enter (or paste comma-separated)...",disabled:l}),i("button",{type:"button",className:"ds-btn ds-btn-primary ds-dict-add-btn",onClick:c,disabled:!a.trim()||l,children:"+ Add"})]}),i(bs,{terms:s,atLimit:l,onRemove:m=>r(Wt(s.filter(f=>f!==m))),onClearAll:()=>{d(""),r("")}})]})]})}function hs(e,t,n){let o=e.options;if(o&&e.key==="inputLanguage"&&t&&!o.includes(t))o=[...o,t];else if(o&&e.key==="sttProvider"){let a=new Set(n);a.add("system"),o=o.filter(d=>a.has(d))}let r=!!(e.key==="sttProvider"&&t&&o&&!o.includes(t));return{optionValues:o,isUnconfiguredSelection:r}}function ys({field:e,values:t,availableSttProviders:n,resetSignal:o,onSave:r}){if(e.key==="dictionary")return i(vs,{label:e.label,help:e.help,value:t.dictionary??"",resetSignal:o,onChange:c=>r({dictionary:c})});let a=t[e.key]??qt[e.key]??"",{optionValues:d,isUnconfiguredSelection:s}=hs(e,a,n),l=`ds-setting-${e.key}`;return u("div",{className:`ds-settings-row ${e.multiline?"stacked":""}`,children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:l,className:"ds-settings-row-label",children:e.label}),e.help&&i("small",{className:"ds-settings-row-help",children:e.help})]}),i("div",{className:"ds-settings-row-control",children:d?u("select",{id:l,className:"ds-select",value:s?"":a,onChange:c=>r({[e.key]:c.target.value}),children:[s&&i("option",{value:"",disabled:!0,hidden:!0,children:`${Eo[a]??a} (Not configured)`}),d.map(c=>i("option",{value:c,children:Eo[c]??c},c))]}):e.multiline?i("textarea",{id:l,className:"ds-custom-prompt-input",value:t[e.key]??"",onChange:c=>r({[e.key]:c.target.value})}):i("input",{id:l,type:e.secret?"password":"text",className:"ds-select",value:t[e.key]??"",onChange:c=>r({[e.key]:c.target.value}),placeholder:e.secret?"Enter API key\u2026":void 0})})]})}function xs(e){let[t,n]=g(e[0]?.id??"ds-sec-voice"),o=x(null);R(()=>{let a=o.current;if(!a)return;let d=()=>{let s=a.scrollTop+40,l=e[0]?.id??"ds-sec-voice";for(let c of e){let p=document.getElementById(c.id);p&&p.offsetTop-a.offsetTop<=s&&(l=c.id)}n(l)};return a.addEventListener("scroll",d,{passive:!0}),()=>a.removeEventListener("scroll",d)},[e]);let r=h(a=>{n(a);let d=document.getElementById(a);d&&typeof d.scrollIntoView=="function"&&d.scrollIntoView({behavior:"smooth",block:"start"})},[]);return{activeSectionId:t,scrollRef:o,jumpToSection:r}}function Kt({category:e,id:t,titleId:n,values:o,availableSttProviders:r,resetSignal:a,onSave:d,onResetVoice:s}){let l=rs[e]??[];return u("section",{id:t,className:"ds-settings-section","aria-labelledby":n,children:[u("div",{className:"ds-settings-section-head",children:[i("h2",{id:n,className:"ds-settings-section-title",children:e}),e!=="Connections"?i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>{e==="Voice & transcription"&&s(),d(Object.fromEntries(l.map(c=>[c.key,qt[c.key]??""])))},children:"Reset"}):null]}),e==="Connections"?i("p",{className:"ds-settings-note",children:"Manage API keys in Zana\u2019s Draft Studio plugin settings."}):null,l.filter(c=>!(c.key==="customPrompt"&&o.tone!=="custom")).map(c=>i(ys,{field:c,values:o,availableSttProviders:r,resetSignal:a,onSave:d},c.key))]})}function Ss(e){let[t,n]=g({}),[o,r]=g(["system"]),[a,d]=g("Loading\u2026"),[s,l]=g(null),[c,p]=g(0),m=x(0),f=x({}),b=x(!0),w=x(e);w.current=e;let v=h(()=>{w.current.call(fe).then(y=>{b.current&&r(qe(y))}).catch(()=>{})},[]);de(Ye,v),de(We,v),R(()=>{b.current=!0;let y=!0;return w.current.call(ge).then(P=>{if(!y)return;let A=P||{};f.current=A,n(A),he(A),d("Saved")}).catch(()=>{y&&d("Could not load settings")}),v(),()=>{y=!1,b.current=!1}},[v]);let S=h(y=>{let P=++m.current,A=f.current={...f.current,...y};n(A),he(A),d("Saving\u2026"),w.current.call(ie,A).then(()=>{P===m.current&&(l(null),d("Saved"))}).catch(()=>{P===m.current&&(l(A),d("Could not save settings."))})},[]),I=h(()=>p(y=>y+1),[]);return{values:t,availableSttProviders:o,status:a,failedPatch:s,resetSignal:c,refreshStatus:v,save:S,triggerVoiceReset:I}}function Ao({rpc:e,onBack:t,pluginId:n}){X();let o=Ss(e),r=N(()=>[{id:"ds-sec-voice",label:"Voice & transcription"},{id:"ds-sec-whisper",label:"Local Whisper"},{id:"ds-sec-audio",label:"Audio & Feedback"},{id:"ds-sec-studio",label:"Draft Studio"},{id:"ds-sec-history",label:"History & Privacy"},{id:"ds-sec-connections",label:"Connections"},...n?[{id:"ds-sec-visibility",label:"Visibility"}]:[]],[n]),{activeSectionId:a,scrollRef:d,jumpToSection:s}=xs(r);return u("div",{className:"ds-settings-shell",children:[u("div",{className:"ds-settings-topbar",children:[u("div",{className:"ds-settings-heading-group",children:[i("h1",{className:"ds-settings-title",children:"Settings"}),i("span",{className:"ds-settings-subtitle",children:"Configure voice and cleanup defaults"})]}),u("div",{className:"ds-settings-topbar-right",children:[u("div",{className:"ds-settings-status",children:[i("span",{role:"status",children:o.status}),o.failedPatch?i("button",{type:"button",className:"ds-btn",onClick:()=>o.save(o.failedPatch),children:"Retry"}):null]}),i("button",{type:"button",className:"ds-btn",onClick:t,children:"Back to Studio"})]})]}),u("div",{className:"ds-settings-body",children:[i("nav",{className:"ds-settings-nav","aria-label":"Settings sections",children:r.map(l=>i("button",{type:"button",className:"ds-settings-nav-item","aria-current":a===l.id?"true":void 0,onClick:()=>s(l.id),children:l.label},l.id))}),i("main",{className:"ds-settings-scroll",ref:d,children:u("div",{className:"ds-settings-content",children:[i(Kt,{category:"Voice & transcription",id:"ds-sec-voice",titleId:"ds-voice-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),i("div",{id:"ds-sec-whisper",className:"ds-settings-section",children:i(mo,{rpc:e,sttProvider:o.values.sttProvider??qt.sttProvider,llmProvider:o.values.llmProvider,onApplyPreset:o.save,onReadyChange:o.refreshStatus})}),i(ds,{values:o.values,onSave:o.save}),i(Kt,{category:"Draft Studio",id:"ds-sec-studio",titleId:"ds-studio-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),i(gs,{rpc:e,values:o.values,onSave:o.save}),i(Kt,{category:"Connections",id:"ds-sec-connections",titleId:"ds-connections-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),n?i("div",{id:"ds-sec-visibility",className:"ds-settings-section",children:i(mt,{pluginId:n})}):null]})})]})]})}function ws(e){try{return Qn(localStorage.getItem(e))}catch{return lt}}function Is(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function Ts(){let[e,t]=g(null),n=x(null),[o,r]=g(null),a=x(null),d=h(l=>{n.current=l,t(l)},[]),s=h(l=>{a.current=l,r(l)},[]);return{draftHistoryId:e,draftHistoryIdRef:n,updateDraftHistoryId:d,resultHistoryId:o,resultHistoryIdRef:a,updateResultHistoryId:s}}function Rs({storageKey:e,activityBusy:t,snapshot:n,draftHistoryIdRef:o,resultHistoryIdRef:r,updateDraftHistoryId:a,updateResultHistoryId:d,applyParsedDraft:s}){let[l,c]=g(null);R(()=>{s(ws(e)),c(e)},[e,s]),R(()=>{l!==e||t||(!n.inputText.trim()&&o.current!==null&&a(null),!n.outputText.trim()&&r.current!==null&&d(null))},[l,e,n.inputText,n.outputText,t,o,r,a,d]),R(()=>{l===e&&Is(e,n)},[l,e,n])}function Do(e,t){let n=Ot(e),o=x(!1),[r,a]=g(!1),[d,s]=g(""),[l,c]=g(""),p=Ts(),[m,f]=g("assistant"),[b,w]=g("assistant"),[v,S]=g("system"),[I,y]=g(""),[P,A]=g(T.improve),[E,D]=g("standard"),[L,$]=g("general"),[W,k]=g(ye),[B,G]=g(""),J=h(()=>{o.current=!0,a(!0)},[]),_=h(C=>{s(C.inputText),c(C.outputText),p.updateDraftHistoryId(C.historyEntryId),p.updateResultHistoryId(C.resultHistoryEntryId),f(C.selectedProviderId),w(C.selectedModelId),o.current=C.userManuallySelected,a(C.userManuallySelected),S(C.sttProvider),y(C.sttModel),A(C.selectedPresetId),D(C.selectedToneId),$(C.selectedPromptStyle),k(C.targetLanguage),G(C.customPrompt)},[p.updateDraftHistoryId,p.updateResultHistoryId]),Y={inputText:d,outputText:l,historyEntryId:p.draftHistoryId,resultHistoryEntryId:p.resultHistoryId,selectedProviderId:m,selectedModelId:b,userManuallySelected:r||o.current,sttProvider:v,sttModel:I,selectedPresetId:P,selectedToneId:E,selectedPromptStyle:L,targetLanguage:W,customPrompt:B};return Rs({storageKey:n,activityBusy:t,snapshot:Y,draftHistoryIdRef:p.draftHistoryIdRef,resultHistoryIdRef:p.resultHistoryIdRef,updateDraftHistoryId:p.updateDraftHistoryId,updateResultHistoryId:p.updateResultHistoryId,applyParsedDraft:_}),{inputText:d,setInputText:s,outputText:l,setOutputText:c,draftHistoryIdRef:p.draftHistoryIdRef,updateDraftHistoryId:p.updateDraftHistoryId,resultHistoryIdRef:p.resultHistoryIdRef,updateResultHistoryId:p.updateResultHistoryId,selectedProviderId:m,setSelectedProviderId:f,selectedModelId:b,setSelectedModelId:w,userManuallySelectedModel:o,markUserManuallySelected:J,sttProvider:v,setSttProvider:S,sttModel:I,setSttModel:y,selectedPresetId:P,setSelectedPresetId:A,selectedToneId:E,setSelectedToneId:D,selectedPromptStyle:L,setSelectedPromptStyle:$,targetLanguage:W,setTargetLanguage:k,customPrompt:B,setCustomPrompt:G}}var V={FREE_OR_LOCAL:0,NANO:10,FLASH_LITE:12,MINI:20,SPARK:22,FLASH:25,LIGHTWEIGHT:28,OPEN_WEIGHT:32,HAIKU:35,REASONING_MINI:42,NEUTRAL_DEFAULT:50,STANDARD_GPT:60,CODEX:62,PRO:65,SONNET:70,REASONING_FULL:75,FLAGSHIP_PRO:85,OPUS:95},Es=[{pattern:/(?:^|[:\s-])free(?=$|[\s)\]])|\bollama\b|\b:local\b/,rank:V.FREE_OR_LOCAL},{pattern:/\bnano\b/,rank:V.NANO},{pattern:/\bflash[- ]?lite\b/,rank:V.FLASH_LITE},{pattern:/\bo[134][- ]mini\b/,rank:V.REASONING_MINI},{pattern:/\bmini\b/,rank:V.MINI},{pattern:/\bspark\b/,rank:V.SPARK},{pattern:/\bflash\b/,rank:V.FLASH},{pattern:/\b(?:lite|light|micro|tiny|small|instant)\b/,rank:V.LIGHTWEIGHT},{pattern:/\bhaiku\b/,rank:V.HAIKU},{pattern:/\bopus\b/,rank:V.OPUS},{pattern:/\b(?:codex[- ]max|ultra|heavy|max)\b/,rank:V.FLAGSHIP_PRO},{pattern:/\b(?:gpt|o[134])[a-z0-9.-]*[- ]pro\b/,rank:V.FLAGSHIP_PRO},{pattern:/\bsonnet\b/,rank:V.SONNET},{pattern:/\b(?:o1|o3|o4)\b/,rank:V.REASONING_FULL},{pattern:/\bpro\b/,rank:V.PRO},{pattern:/\bcodex\b/,rank:V.CODEX},{pattern:/\bgpt[- ]?\d/,rank:V.STANDARD_GPT},{pattern:/\bdeepseek[- ]?(?:r1|reasoner)\b/,rank:V.REASONING_MINI},{pattern:/\b(?:deepseek|llama|qwen|gemma|mistral)\b/,rank:V.OPEN_WEIGHT}];function Mo(e){let n=`${e.id} ${e.label??""}`.toLowerCase().replace(/[_/]+/g," ");for(let o of Es)if(o.pattern.test(n))return o.rank;return V.NEUTRAL_DEFAULT}function Cs(e,t){let n=Mo(e)-Mo(t);return n!==0?n:(e.label||e.id).localeCompare(t.label||t.id,void 0,{sensitivity:"base",numeric:!0})}function Zt(e){return[...e].sort(Cs)}var Ps={"assistant:assistant":"assistant"};function As(e,t){return[...e].sort((n,o)=>t(n).localeCompare(t(o),void 0,{sensitivity:"base",numeric:!0}))}function ko(e,t){let n=e.toLowerCase();return!!(t.providerId&&n===t.providerId.toLowerCase()||t.familyId&&n.includes(t.familyId.toLowerCase()))}function Ds(e){return Xn.map(t=>{let n=ko(t.id,e);return{...t,isComposerMatch:n,models:Zt(t.models).map(o=>({...o,isComposerMatch:n}))}})}function Ms(e,t){let n=ko(e.providerId,t),o=Zt(e.models).map(r=>({id:r.id,key:Ps[`${e.providerId}:${r.id}`]??r.id,label:r.label||r.id,providerId:e.providerId,isComposerMatch:n}));return{id:e.providerId,displayName:e.displayName||e.providerId,isComposerMatch:n,error:e.error??null,models:o}}function No(e,t){let n=(e??[]).filter(r=>Array.isArray(r.models)&&r.models.length>0),o=n.length===0?Ds(t):n.map(r=>Ms(r,t));return As(o,r=>r.displayName||r.id)}function ks(e,t){let n=e.find(o=>o.isComposerMatch&&o.models.length>0)??e.find(o=>o.isComposerMatch);if(n){let o=n.models[0];return{providerId:n.id,modelId:o?o.key||o.id:void 0}}if(t&&t.providerId!=="assistant"){let o=e.find(r=>r.id===t.providerId&&r.models.length>0);if(o){let a=(t.modelId?o.models.find(d=>d.id===t.modelId||d.key===t.modelId):void 0)??o.models[0];return{providerId:o.id,modelId:a?a.key||a.id:void 0}}}return null}function Ns(e,t,n){let o=e.indexOf(ct),r=o>=0?e.slice(0,o):null,a=o>=0?e.slice(o+ct.length):e,d=r?t.filter(s=>s.id===r):t;for(let s of d){let l=s.models.find(c=>c.key===a||c.id===a);if(l)return{providerId:s.id,selectedModelKey:l.key||l.id,actualModelId:l.id}}return{providerId:n,selectedModelKey:"",actualModelId:a}}function Ls(e){return e.some(t=>t.providerId!=="assistant"&&Array.isArray(t.models)&&t.models.length>0)}function Lo(e,t,n,o){!t.current||n>=Ut.length||(e.current=setTimeout(()=>{t.current&&o()},Ut[n]))}function _s(e,t,n){let[o,r]=g(null),[a,d]=g(!0),[s,l]=g(null),c=x(0),p=x(null),m=h(()=>{p.current&&clearTimeout(p.current),p.current=null},[]),f=h((b={})=>{let w=b.refresh===!0,v=b.retryAttempt??0;m();let S=++c.current;d(!0),(w||v===0)&&l(null);let I=()=>f({retryAttempt:v+1});e.current.call(mn,w?{refresh:!0}:void 0).then(y=>{if(!t.current||c.current!==S)return;let P=Array.isArray(y)?y:[];r(P),d(!1),!Ls(P)&&!w&&Lo(p,t,v,I)}).catch(()=>{!t.current||c.current!==S||(d(!1),l("Could not load Composer models. Using Zana Assistant."),Lo(p,t,v,I))})},[m,t,e]);return de(We,b=>{!t.current||!Array.isArray(b)||(c.current++,r(b),d(!1),l(null),m(),n())}),R(()=>()=>{c.current++,m()},[m]),{discoveredProviders:o,isLoadingModels:a,modelsLoadError:s,loadAvailableModels:f}}function Os({rpcRef:e,providerOptions:t,activeProvider:n,activeModel:o,selectedProviderId:r,setSelectedProviderId:a,setSelectedModelId:d,userManuallySelectedModel:s,onManualModelSelect:l,onErrorNotice:c}){let[p,m]=g(!0),f=x(!0),b=x(0),w=h(I=>{f.current=I,m(I)},[]),v=h(I=>{let y=++b.current,P=f.current;w(I);let A=I?n?.id??"assistant":"none",E=I?o?.id??"assistant":"";e.current.call(ie,{llmProvider:A,llmModel:E}).catch(()=>{b.current===y&&w(P),c("Could not update cleanup setting.")})},[o?.id,n?.id,c,e,w]),S=h(I=>{let y=Ns(I,t,r);y.selectedModelKey&&(s.current=!0,l?.(),a(y.providerId),d(y.selectedModelKey),f.current&&e.current.call(ie,{llmProvider:y.providerId,llmModel:y.actualModelId}).catch(()=>{c("Could not update refinement model setting.")}))},[c,l,t,e,r,d,a,s]);return{autoCleanupEnabled:p,setAutoCleanupEnabled:w,handleToggleAutoCleanup:v,handleGroupedModelChange:S}}function _o(e){let{rpc:t,mountedRef:n,composerProviderId:o,composerFamilyId:r,selectedProviderId:a,setSelectedProviderId:d,selectedModelId:s,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:p,savedLlmSettings:m,onModelsRealtimeRefresh:f,onErrorNotice:b}=e,w=x(t);w.current=t;let v=_s(w,n,f),S=N(()=>No(v.discoveredProviders,{providerId:o,familyId:r}),[v.discoveredProviders,o,r]),I=N(()=>S.find(E=>E.id===a)??S[0],[S,a]),y=I?.models??[],P=N(()=>y.find(E=>E.id===s||E.key===s)??y[0],[y,s]);R(()=>{if(v.discoveredProviders===null||c.current||S.length===0)return;let E=ks(S,m);E&&(d(E.providerId),E.modelId&&l(E.modelId))},[v.discoveredProviders,S,m,l,d,c]);let A=Os({rpcRef:w,providerOptions:S,activeProvider:I,activeModel:P,selectedProviderId:a,setSelectedProviderId:d,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:p,onErrorNotice:b});return{isLoadingModels:v.isLoadingModels,modelsLoadError:v.modelsLoadError,loadAvailableModels:v.loadAvailableModels,providerOptions:S,activeProvider:I,activeModel:P,...A}}function Oo(){let[e,t]=g(null),[n,o]=g(null),r=x(null),a=x(null),d=h(()=>{r.current&&(clearTimeout(r.current),r.current=null),a.current&&(clearTimeout(a.current),a.current=null)},[]);R(()=>d,[d]);let s=h((c,p=2500)=>{r.current&&clearTimeout(r.current),t(c),r.current=setTimeout(()=>{t(m=>m===c?null:m)},p)},[]),l=h((c,p=2500)=>{a.current&&clearTimeout(a.current),o(c),a.current=setTimeout(()=>{o(m=>m===c?null:m)},p)},[]);return{statusNotice:e,insertNotice:n,setStatusNotice:t,flashStatusNotice:s,flashInsertNotice:l}}function Hs(e,t,n){return e===T.translate||e===T.prompt?"standard":e===T.custom?"custom":e===T.improve?t:n||"technical"}function js(e){return e.presetId&&Ie.has(e.presetId)?e.presetId:e.targetLanguage?T.translate:e.promptStyle?T.prompt:e.tone==="custom"?T.custom:T.improve}function Fs({inputText:e,outputText:t,setInputText:n,flashStatusNotice:o,onPasteUnavailable:r}){let[a,d]=g(!1),[s,l]=g(!1),c=x(null),p=x(null);R(()=>()=>{c.current&&clearTimeout(c.current),p.current&&clearTimeout(p.current)},[]);let m=h(async()=>{let w=await Ln();if(w.status==="ok"){n(v=>be(v,w.text)),o("Pasted from clipboard into input draft!");return}if(w.status==="empty"){o("Clipboard is empty.");return}r?.(),o(`Clipboard access blocked \u2014 press ${Nn()} to paste.`,4e3)},[o,r,n]),f=h(async()=>{e&&(await le(e)?(l(!0),c.current&&clearTimeout(c.current),c.current=setTimeout(()=>l(!1),2e3),o("Input draft copied to clipboard!")):o("Failed to copy to clipboard.",3e3))},[o,e]),b=h(async()=>{t&&(await le(t)?(d(!0),p.current&&clearTimeout(p.current),p.current=setTimeout(()=>d(!1),2e3),o("Refined output copied to clipboard!")):o("Failed to copy to clipboard.",3e3))},[o,t]);return{isCopiedInput:s,isCopiedOutput:a,handlePasteInput:m,handleCopyInput:f,handleCopyOutput:b}}function Us({rpc:e,mountedRef:t,projectId:n,activeThreadId:o,inputText:r,setOutputText:a,draftHistoryIdRef:d,updateDraftHistoryId:s,updateResultHistoryId:l,selectedPresetId:c,selectedToneId:p,selectedPromptStyle:m,targetLanguage:f,customPrompt:b,activeProvider:w,activeModelId:v,flashStatusNotice:S}){let[I,y]=g(!1),[P,A]=g(null),E=x(0),D=h(()=>{E.current++,t.current&&y(!1)},[t]);R(()=>()=>{E.current++,t.current&&y(!1)},[t,n]);let L=h(async()=>{let W=r.trim();if(!W||I||!v||c===T.custom&&!b.trim())return;let k=He.find(H=>H.id===c),B=c===T.custom,G=c===T.translate,J=c===T.prompt,_=Hs(c,p,k?.tone),Y=w?.id??"assistant",C=++E.current;y(!0);try{let H=await e.call(pn,{text:W,tone:_,...G?{targetLanguage:f}:{},...J?{promptStyle:m}:{},...B?{customPrompt:b.trim()}:{},...!B&&!G&&!J&&k?.instruction?{instruction:k.instruction}:{},llmProvider:Y,llmModel:v,source:"studio",presetId:c,...n?{projectId:n}:{},...o?{threadId:o}:{},...d.current?{historyEntryId:d.current}:{}});if(!t.current||E.current!==C)return;H.ok?(H.historyEntryId&&(s(H.historyEntryId),l(H.historyEntryId)),a(H.text),A(`${w?.displayName||Y}: ${H.llmModel||v}`)):S(H.message,4e3)}catch(H){if(!t.current||E.current!==C)return;S(H instanceof Error?H.message:"Refinement request failed.",4e3)}finally{t.current&&E.current===C&&y(!1)}},[v,w,o,b,d,S,r,I,t,n,e,c,m,p,a,f,s,l]),$=x(L);return $.current=L,{isRefining:I,lastUsedModel:P,handleRefine:L,handleRefineRef:$,invalidateRefinement:D}}function Vs(e,t,n,o){return h(r=>{if(r){if(e&&typeof e.updateText=="function")try{e.updateText(a=>be(a,r)),e.focus?.(),n("Inserted into Composer!"),o("Inserted into Composer!");return}catch{}if(t&&typeof t.toCompose=="function"){t.toCompose({initialPrompt:r,focusPrompt:!0}),n("Opened in New Thread Composer!"),o("Opened in New Thread Composer!");return}le(r).then(a=>{o(a?"No active composer \u2014 copied prompt to clipboard.":"Composer focus unavailable.",3e3)})}},[e,n,o,t])}function Ho(e){let[t,n]=g(!1),o=N(()=>e.outputText&&t?at(e.inputText,e.outputText):[],[e.inputText,e.outputText,t]),r=Us(e),a=Fs(e),d=Vs(e.composer,e.navigate,e.flashInsertNotice,e.flashStatusNotice),s=h(()=>{e.inputText&&(r.invalidateRefinement(),e.setInputText(""),e.updateDraftHistoryId(null),e.flashStatusNotice("Draft cleared."))},[e.flashStatusNotice,e.inputText,e.setInputText,e.updateDraftHistoryId,r.invalidateRefinement]),l=h(()=>{e.outputText&&(r.invalidateRefinement(),e.setOutputText(""),n(!1),e.updateResultHistoryId(null),e.flashStatusNotice("Result cleared."))},[e.flashStatusNotice,e.outputText,e.setOutputText,e.updateResultHistoryId,r.invalidateRefinement]),c=h(()=>{e.outputText&&(r.invalidateRefinement(),e.setInputText(e.outputText),e.updateDraftHistoryId(e.resultHistoryIdRef.current),e.setOutputText(""),e.updateResultHistoryId(null),n(!1),e.flashStatusNotice("Refined output moved to input draft."))},[e.flashStatusNotice,e.outputText,e.resultHistoryIdRef,e.setInputText,e.setOutputText,e.updateDraftHistoryId,e.updateResultHistoryId,r.invalidateRefinement]),p=h(m=>{if(r.invalidateRefinement(),e.updateDraftHistoryId(null),e.updateResultHistoryId(null),e.setInputText(m.rawText),e.setOutputText(m.kind==="refinement"||m.outputText!==m.rawText?m.outputText:""),m.kind==="refinement"||m.presetId||m.targetLanguage||m.promptStyle||m.customPrompt){let f=js(m);e.setSelectedPresetId(f),m.tone&&ee.some(b=>b.id===m.tone)&&e.setSelectedToneId(m.tone),m.targetLanguage&&e.setTargetLanguage(ce(m.targetLanguage)?.code??ye),m.promptStyle&&te.some(b=>b.id===m.promptStyle)?e.setSelectedPromptStyle(m.promptStyle):f===T.prompt&&e.setSelectedPromptStyle(Ke),e.setCustomPrompt(m.customPrompt??"")}n(!1),e.setPendingLoadEntry(null),e.setSettingsOpen(!1),e.setActiveTab("studio"),e.flashStatusNotice("Loaded entry into Studio.")},[e.flashStatusNotice,e.setActiveTab,e.setCustomPrompt,e.setInputText,e.setOutputText,e.setPendingLoadEntry,e.setSelectedPresetId,e.setSelectedPromptStyle,e.setSelectedToneId,e.setSettingsOpen,e.setTargetLanguage,e.updateDraftHistoryId,e.updateResultHistoryId,r.invalidateRefinement]);return{isRefining:r.isRefining,lastUsedModel:r.lastUsedModel,showDiff:t,setShowDiff:n,isCopiedInput:a.isCopiedInput,isCopiedOutput:a.isCopiedOutput,diffTokens:o,handleRefine:r.handleRefine,handleRefineRef:r.handleRefineRef,handlePasteInput:a.handlePasteInput,handleCopyInput:a.handleCopyInput,handleCopyOutput:a.handleCopyOutput,handleClearDraft:s,handleClearResult:l,handleReplaceInput:c,insertTextIntoComposer:d,applyHistoryEntryToStudio:p}}function Bs(e,t,n){let o=e||{};typeof o.sttProvider=="string"&&o.sttProvider&&t.setSttProvider(o.sttProvider),typeof o.sttModel=="string"&&t.setSttModel(o.sttModel),typeof o.llmProvider=="string"&&o.llmProvider&&o.llmProvider!=="none"?n({providerId:o.llmProvider,modelId:typeof o.llmModel=="string"&&o.llmModel?o.llmModel:void 0}):o.llmProvider==="none"&&n(null),e&&typeof e=="object"&&t.updateAudioPrefsIfChanged(he(o))}function jo(e){let[t,n]=g(null),o=x(!0),r=x(0),a=x(0),d=x(e.rpc);d.current=e.rpc;let s=x(e);s.current=e;let l=h(m=>{m&&(m.llmProvider&&s.current.setAutoCleanupEnabled(m.llmProvider!=="none"),m.sttProvider&&s.current.setSttProvider(m.sttProvider),typeof m.sttKeyConfigured=="boolean"&&s.current.setSttKeyConfigured(m.sttKeyConfigured),s.current.setAvailableSttProviders(qe(m)))},[]),c=h(()=>{let m=++r.current;d.current.call(fe).then(f=>{o.current&&r.current===m&&l(f)}).catch(f=>{!o.current||r.current!==m||(console.warn(`[DraftStudio] ${fe} failed:`,f),s.current.onErrorNotice?.("Could not refresh Draft Studio status."))})},[l]),p=h(()=>{let m=++a.current;d.current.call(ge).then(f=>{!o.current||a.current!==m||Bs(f,s.current,n)}).catch(f=>{!o.current||a.current!==m||(console.warn(`[DraftStudio] ${ge} failed:`,f),s.current.onErrorNotice?.("Could not load Draft Studio settings."))})},[]);return R(()=>(o.current=!0,c(),p(),()=>{o.current=!1,r.current++,a.current++}),[p,c]),{mountedRef:o,savedLlmSettings:t,refreshStatus:c,loadStudioSettings:p}}async function zs(e,t,n,o){let r=await e.stop();if(!o.isCurrentOp())return;z("stop",n);let a=await et(o.rpcRef.current,r);if(!o.isCurrentOp())return;let d=await o.rpcRef.current.call($e,{audio:a.base64,mimeType:a.mimeType,transcriptionOnly:!0,source:"studio",...o.projectId?{projectId:o.projectId}:{},...o.activeThreadId?{threadId:o.activeThreadId}:{},...typeof t=="number"?{audioDurationMs:t}:{},...o.draftHistoryIdRef.current?{historyEntryId:o.draftHistoryIdRef.current}:{}});o.isCurrentOp()&&(d.ok&&d.status==="ok"?(z("complete",n),d.historyEntryId&&o.updateDraftHistoryId(d.historyEntryId),o.setInputText(s=>be(s,d.text)),o.setDictationError(null)):d.ok&&d.status==="no-speech"?o.flashStatusNotice("No speech detected. Try speaking closer to the microphone.",4e3):d.ok||(z("error",n),o.flashStatusNotice(d.message,4e3),o.setDictationError(d.message),d.code==="MISSING_KEY"&&(o.setSttKeyConfigured(!1),o.refreshStatus())))}function $s(e,t,n){let o=x(null),r=x(null),a=h(()=>{o.current&&(clearInterval(o.current),o.current=null),r.current&&(clearInterval(r.current),r.current=null)},[]),d=h(()=>{a(),o.current=setInterval(()=>t(s=>s+1),1e3),r.current=setInterval(()=>{e.current&&n(e.current.getAudioLevel?.()??null)},100)},[e,a,n,t]);return{clearStudioTimers:a,startStudioTimers:d}}function Gs({rpcRef:e,setSttProvider:t,setSttModel:n,setDictationError:o,refreshStatus:r,flashStatusNotice:a}){let d=h(l=>{t(l),o(null),e.current.call(ie,{sttProvider:l}).then(()=>r()).catch(()=>a("Could not update speech provider setting."))},[a,r,e,o,t]),s=h(l=>{n(l),e.current.call(ie,{sttModel:l}).catch(()=>a("Could not update speech model setting."))},[a,e,n]);return{handleSttProviderChange:d,handleSttModelChange:s}}function Fo({rpc:e,mountedRef:t,projectId:n,activeThreadId:o,sttProvider:r,setSttProvider:a,setSttModel:d,draftHistoryIdRef:s,updateDraftHistoryId:l,setInputText:c,refreshStatus:p,flashStatusNotice:m,startSession:f=me}){let[b,w]=g(!0),[v,S]=g(["system"]),[I,y]=g(null),[P,A]=g(!1),[E,D]=g(!1),[L,$]=g(!1),[W,k]=g(0),[B,G]=g(null),[J,_]=g(()=>ve()),Y=x(J);Y.current=J;let C=x(null),H=x(null),oe=x(!1),xe=x(0),Fe=x(n);Fe.current=n;let ft=x(e);ft.current=e;let{clearStudioTimers:Se,startStudioTimers:Jt}=$s(C,k,G),Qt=Gs({rpcRef:ft,setSttProvider:a,setSttModel:d,setDictationError:y,refreshStatus:p,flashStatusNotice:m}),Vo=h(O=>{_(j=>j.micDeviceId===O.micDeviceId&&j.micLabel===O.micLabel&&j.soundCuesEnabled===O.soundCuesEnabled&&j.soundCuesVolume===O.soundCuesVolume?j:O)},[]);R(()=>()=>{xe.current++,oe.current=!1,H.current=null,Se(),C.current&&(C.current.cancel(),C.current=null),t.current&&(A(!1),D(!1),$(!1),G(null))},[Se,t,n]);let Ue=h((O,j)=>()=>t.current&&xe.current===O&&Fe.current===j,[t]),Ve=h(async O=>{let j=Fe.current,gt=++xe.current,De=Ue(gt,j);D(!1),G(null),Se();let Q=C.current;C.current=null;let q=H.current;H.current=null;let we=q!==null?Math.max(0,Date.now()-q):void 0;if(Q){$(!0);try{await zs(Q,we,O,{rpcRef:ft,isCurrentOp:De,projectId:j,activeThreadId:o,draftHistoryIdRef:s,updateDraftHistoryId:l,setInputText:c,setDictationError:y,setSttKeyConfigured:w,refreshStatus:p,flashStatusNotice:m})}catch(Me){if(!De())return;z("error",O),m(Me instanceof Error?Me.message:"Transcription failed.")}finally{De()&&$(!1)}}},[o,Se,s,m,Ue,p,c,l]),en=h(async(O,j)=>{if(y(null),ne(r)&&!b){z("error",j);let q=r==="openai"?"OpenAI":"Google Gemini";y(`API key required for direct ${q} speech-to-text. Switch to System (Zana Voice) below to dictate using host voice.`),m(`API key required for ${q}. Switch to System (Zana Voice) to dictate thoughts.`);return}let gt=Fe.current,De=++xe.current,Q=Ue(De,gt);oe.current=!0,A(!0);try{let q=z("start",j);if(q&&(await q,!Q()))return;let we=await(O.micDeviceId!==U?f({deviceId:O.micDeviceId}):f());if(!Q()){we.cancel();return}we.onError=Me=>{Q()&&(C.current=null,H.current=null,D(!1),G(null),Se(),z("error",j),y(Me.message),m(Me.message))},we.onAutoStop=()=>{Q()&&(m("Recording limit reached. Transcribing captured audio."),Ve(j))},C.current=we,H.current=Date.now(),D(!0),k(0),Jt()}catch(q){if(!Q())return;z("error",j),m(q instanceof Error?q.message:"Microphone access denied.")}finally{Q()&&(oe.current=!1,A(!1))}},[Se,m,Ue,f,Jt,Ve,b,r]),Bo=h(async()=>{if(oe.current||L)return;let O=Y.current,j={enabled:O.soundCuesEnabled,volume:O.soundCuesVolume};E?await Ve(j):await en(O,j)},[E,L,en,Ve]),tn=N(()=>{let O=new Set(v);return O.add("system"),Ft.filter(j=>O.has(j.id))},[v]);return{sttKeyConfigured:b,setSttKeyConfigured:w,availableSttProviders:v,setAvailableSttProviders:S,visibleSttOptions:tn,isCurrentSttAvailable:tn.some(O=>O.id===r),dictationError:I,setDictationError:y,isStarting:P,isRecording:E,isTranscribing:L,recordingSeconds:W,audioLevel:B,updateAudioPrefsIfChanged:Vo,handleToggleDictation:Bo,handleSttProviderChange:Qt.handleSttProviderChange,handleSttModelChange:Qt.handleSttModelChange}}function Uo({focusWindow:e,bringBack:t}){return X(),u("div",{className:"ds-container","data-testid":"ds-detached-placeholder",children:[i("style",{children:Oe}),i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[i("div",{className:"ds-empty-icon",children:i(ut,{})}),i("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is open in its own window"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Focus the floating window or bring Draft Studio back to this project tab."}),u("div",{style:{display:"flex",gap:8,marginTop:4},children:[i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:e,children:"Focus Window"}),i("button",{type:"button",className:"ds-btn",onClick:t,children:"Bring Back"})]})]})})]})}function Ys(e){let t=sn();return t||(e&&e.replace(/^\/+/,"").toLowerCase()===Te?"history":"studio")}function Ws(e){let[t,n]=g(()=>Ys(e)),[o,r]=g(!1),[a,d]=g(null);return R(()=>{e&&e.replace(/^\/+/,"").toLowerCase()===Te&&(r(!1),n("history"))},[e]),R(()=>an(s=>{r(!1),n(s)}),[]),{activeTab:t,setActiveTab:n,settingsOpen:o,setSettingsOpen:r,pendingLoadEntry:a,setPendingLoadEntry:d}}function Ks(e){let t=In(e.pluginId),n=wn(),o=Ee(),r=Ce(),a=Xe(),d=Pe(),s=_e(o?.scope,r).threadId,l=Ws(e.subPath),c=Oo(),[p,m]=g(!1),f=Do(e.projectId,p),b=x(null),w=x(null),v=h(()=>{b.current?.focus()},[]),S=x({setAutoCleanupEnabled:D=>{},setSttKeyConfigured:D=>{},setAvailableSttProviders:D=>{},updateAudioPrefsIfChanged:D=>{},refreshStatus:()=>{}}),I=jo({rpc:t,setAutoCleanupEnabled:D=>S.current.setAutoCleanupEnabled(D),setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,setSttKeyConfigured:D=>S.current.setSttKeyConfigured(D),setAvailableSttProviders:D=>S.current.setAvailableSttProviders(D),updateAudioPrefsIfChanged:D=>S.current.updateAudioPrefsIfChanged(D),onErrorNotice:D=>c.flashStatusNotice(D)}),y=_o({rpc:t,mountedRef:I.mountedRef,composerProviderId:o?.providerId,composerFamilyId:o?.familyId,selectedProviderId:f.selectedProviderId,setSelectedProviderId:f.setSelectedProviderId,selectedModelId:f.selectedModelId,setSelectedModelId:f.setSelectedModelId,userManuallySelectedModel:f.userManuallySelectedModel,onManualModelSelect:f.markUserManuallySelected,savedLlmSettings:I.savedLlmSettings,onModelsRealtimeRefresh:I.refreshStatus,onErrorNotice:D=>c.flashStatusNotice(D)}),P=Fo({rpc:t,mountedRef:I.mountedRef,projectId:e.projectId,activeThreadId:s,sttProvider:f.sttProvider,setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,setInputText:f.setInputText,refreshStatus:I.refreshStatus,flashStatusNotice:c.flashStatusNotice,startSession:e.startSession});S.current.setAutoCleanupEnabled=y.setAutoCleanupEnabled,S.current.setSttKeyConfigured=P.setSttKeyConfigured,S.current.setAvailableSttProviders=P.setAvailableSttProviders,S.current.updateAudioPrefsIfChanged=P.updateAudioPrefsIfChanged,S.current.refreshStatus=I.refreshStatus;let A=Ho({rpc:t,mountedRef:I.mountedRef,composer:n,navigate:a,projectId:e.projectId,activeThreadId:s,inputText:f.inputText,setInputText:f.setInputText,outputText:f.outputText,setOutputText:f.setOutputText,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,resultHistoryIdRef:f.resultHistoryIdRef,updateResultHistoryId:f.updateResultHistoryId,selectedPresetId:f.selectedPresetId,setSelectedPresetId:f.setSelectedPresetId,selectedToneId:f.selectedToneId,setSelectedToneId:f.setSelectedToneId,selectedPromptStyle:f.selectedPromptStyle,setSelectedPromptStyle:f.setSelectedPromptStyle,targetLanguage:f.targetLanguage,setTargetLanguage:f.setTargetLanguage,customPrompt:f.customPrompt,setCustomPrompt:f.setCustomPrompt,activeProvider:y.activeProvider,activeModelId:y.activeModel?.id,setSettingsOpen:l.setSettingsOpen,setActiveTab:l.setActiveTab,setPendingLoadEntry:l.setPendingLoadEntry,flashStatusNotice:c.flashStatusNotice,flashInsertNotice:c.flashInsertNotice,onPasteUnavailable:v}),E=P.isStarting||P.isRecording||P.isTranscribing||A.isRefining;return R(()=>{m(E)},[E]),R(()=>{y.loadAvailableModels()},[y.loadAvailableModels]),{rpc:t,visibility:d,nav:l,notices:c,draft:f,sync:I,models:y,voice:P,actions:A,draftInputRef:b,customPromptInputRef:w}}function Xt(e){X();let t=Ks(e),[n,o]=g(!1),[r,a]=g(null),d=it({onCopied:()=>t.notices.flashStatusNotice("Selected text copied to clipboard!"),onCopyFailed:()=>t.notices.flashStatusNotice("Failed to copy to clipboard.",3e3)}),s=h(()=>{t.nav.setSettingsOpen(!1),t.voice.updateAudioPrefsIfChanged(ve()),t.sync.loadStudioSettings(),t.sync.refreshStatus(),t.models.loadAvailableModels()},[t.models,t.nav,t.sync,t.voice]),l=h(v=>{if(!(v.ctrlKey||v.metaKey))return;let S=v.key.toLowerCase();S==="k"?(v.preventDefault(),t.nav.setSettingsOpen(!1),t.nav.setActiveTab("studio"),t.draft.setSelectedPresetId(T.custom),setTimeout(()=>t.customPromptInputRef.current?.focus(),0)):S==="enter"&&!t.nav.settingsOpen&&t.nav.activeTab==="studio"&&(v.preventDefault(),t.actions.handleRefineRef.current())},[t.actions.handleRefineRef,t.customPromptInputRef,t.draft,t.nav]);if(e.projectId&&!t.visibility.showInProjects)return i(ro,{pluginId:e.pluginId,headerActions:e.headerActions,reenablingProjectTab:n,reenableError:r,onReenable:()=>{e.pluginId&&(o(!0),a(null),Je(e.pluginId,{showInProjects:!0}).catch(v=>a(v instanceof Error?v.message:"Could not update plugin settings.")).finally(()=>o(!1)))}});let{activeProvider:c,activeModel:p,providerOptions:m}=t.models,f=ee.find(v=>v.id===t.draft.selectedToneId)?.label??t.draft.selectedToneId,b=te.find(v=>v.id===t.draft.selectedPromptStyle)?.label??t.draft.selectedPromptStyle,w=!!(!t.actions.isRefining&&t.draft.inputText.trim()&&p&&(t.draft.selectedPresetId!==T.custom||t.draft.customPrompt.trim()));return u("div",{className:"ds-container",onKeyDown:l,children:[i("style",{children:Oe}),i(no,{projectId:e.projectId,settingsOpen:t.nav.settingsOpen,activeTab:t.nav.activeTab,headerActions:e.headerActions,onSelectTab:v=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen&&s(),t.nav.setActiveTab(v)},onToggleSettings:()=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen?s():t.nav.setSettingsOpen(!0)}}),t.nav.pendingLoadEntry?i(oo,{onCancel:()=>t.nav.setPendingLoadEntry(null),onConfirm:()=>t.actions.applyHistoryEntryToStudio(t.nav.pendingLoadEntry)}):null,t.nav.settingsOpen?i(Ao,{rpc:t.rpc,pluginId:e.pluginId,onBack:s}):t.nav.activeTab==="history"?u("div",{className:"ds-history-tab-panel",children:[i(Kn,{rpc:t.rpc,projectId:e.projectId,onLoadIntoStudio:v=>{t.draft.inputText.trim()||t.draft.outputText.trim()?t.nav.setPendingLoadEntry(v):t.actions.applyHistoryEntryToStudio(v)},onInsertIntoComposer:t.actions.insertTextIntoComposer,onOpenSettings:()=>t.nav.setSettingsOpen(!0),onStatusNotice:t.notices.flashStatusNotice}),i(zt,{className:"ds-panel-foot ds-history-foot",insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice})]}):u("div",{className:"ds-studio-workspace",children:[u("main",{className:"ds-stage",children:[i(lo,{dictationError:t.voice.dictationError,showMissingKeyBanner:!!(ne(t.draft.sttProvider)&&!t.voice.sttKeyConfigured&&!t.voice.dictationError),modelErrorMessage:c?.error||t.models.modelsLoadError,sttProvider:t.draft.sttProvider,onSwitchToSystemStt:()=>t.voice.handleSttProviderChange("system")}),i(co,{inputText:t.draft.inputText,isCopiedInput:t.actions.isCopiedInput,textareaRef:t.draftInputRef,onChange:t.draft.setInputText,onPaste:()=>void t.actions.handlePasteInput(),onCopy:()=>void t.actions.handleCopyInput(),onClear:t.actions.handleClearDraft,onContextMenu:d.handleContextMenu}),i("div",{className:"ds-pipeline-bridge","aria-hidden":"true",children:i("span",{className:"ds-pipeline-chip",children:jt(t.draft.selectedPresetId,f,t.draft.targetLanguage,b)})}),i(uo,{outputText:t.draft.outputText,showDiff:t.actions.showDiff,diffTokens:t.actions.diffTokens,isCopiedOutput:t.actions.isCopiedOutput,insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice,lastUsedModel:t.actions.lastUsedModel,onSetShowDiff:t.actions.setShowDiff,onReplaceInput:t.actions.handleReplaceInput,onCopy:()=>void t.actions.handleCopyOutput(),onClear:t.actions.handleClearResult,onChange:t.draft.setOutputText,onContextMenu:d.handleContextMenu})]}),i(ao,{sttProvider:t.draft.sttProvider,sttModel:t.draft.sttModel,sttKeyConfigured:t.voice.sttKeyConfigured,visibleSttOptions:t.voice.visibleSttOptions,isCurrentSttAvailable:t.voice.isCurrentSttAvailable,isStarting:t.voice.isStarting,isRecording:t.voice.isRecording,isTranscribing:t.voice.isTranscribing,recordingSeconds:t.voice.recordingSeconds,audioLevel:t.voice.audioLevel,onToggleDictation:()=>void t.voice.handleToggleDictation(),onSttProviderChange:t.voice.handleSttProviderChange,onSttModelChange:t.voice.handleSttModelChange,selectedPresetId:t.draft.selectedPresetId,selectedToneId:t.draft.selectedToneId,selectedPromptStyle:t.draft.selectedPromptStyle,targetLanguage:t.draft.targetLanguage,customPrompt:t.draft.customPrompt,customPromptInputRef:t.customPromptInputRef,isRefining:t.actions.isRefining,canRefine:w,onSelectPreset:t.draft.setSelectedPresetId,onSelectTone:t.draft.setSelectedToneId,onSelectPromptStyle:t.draft.setSelectedPromptStyle,onTargetLanguageChange:t.draft.setTargetLanguage,onCustomPromptChange:t.draft.setCustomPrompt,providerOptions:m,selectedGroupedModelValue:c&&p?je(c.id,p.key||p.id):"",hasAnyModels:m.some(v=>v.models.length>0),isLoadingModels:t.models.isLoadingModels,lastUsedModel:t.actions.lastUsedModel,autoCleanupEnabled:t.models.autoCleanupEnabled,activeModelSummary:p?p.label||p.id:c?.displayName??"",onModelChange:t.models.handleGroupedModelChange,onRefreshModels:()=>t.models.loadAvailableModels({refresh:!0}),onToggleAutoCleanup:t.models.handleToggleAutoCleanup,onRefine:()=>void t.actions.handleRefine(),onInsertIntoComposer:()=>t.actions.insertTextIntoComposer(t.draft.outputText||t.draft.inputText),hasInputOrOutput:!!(t.draft.inputText||t.draft.outputText),hasOutput:!!t.draft.outputText})]}),i(st,{menu:d.menu,menuRef:d.menuRef,onCopy:()=>void d.handleCopySelection()})]})}var pu=rn(e=>{X(),e.composer.customize({id:"draft-studio-mic",actions:[{id:"draft-studio-mic",component:kn}]}),e.slots.navPanel?.({id:ae,title:"Draft Studio",icon:"Sparkles",path:ae,component:Xt}),e.slots.projectTab?.({id:Ze,label:"Draft Studio",icon:"Sparkles",order:50,global:!1,header:"custom",detachable:!0,component:Xt,detachedPlaceholder:Uo}),e.slots.settingsSection?.({id:"draft-studio-visibility",title:"Where Draft Studio Appears",description:"Choose whether Draft Studio appears inside projects and in chat composers.",component:mt}),e.slots.commandPaletteAction?.({id:"open-draft-studio",title:"Draft Studio: Open Canvas",isAvailable:()=>!0,run:t=>{if(It("studio"),typeof t.toPluginPanel=="function"){t.toPluginPanel(ae);return}t.navigate?.(`/${ae}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-history",title:"Draft Studio: Open History",isAvailable:()=>!0,run:t=>{if(It("history"),typeof t.toPluginPanel=="function"){t.toPluginPanel(ae,{subPath:Te});return}t.navigate?.(`/${ae}/${Te}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-project",title:"Draft Studio: Open in This Project",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&typeof t.toProject=="function"&&t.toProject(t.projectId,{tabId:Ze})}})});export{ae as DRAFT_STUDIO_PANEL_PATH,Ze as DRAFT_STUDIO_PROJECT_TAB_ID,pu as default};
