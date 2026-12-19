function on(){let e=globalThis.__ZCC_PLUGIN_HOST__;if(!e)throw new Error("plugin host is not available");return e}function pe(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function ze(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}async function rn(e,t,n){return on().callRpc(e,t,n)}async function vt(e,t){return on().setSettings(e,t)}function sn(e){return{__zccPluginApp:!0,setup:e}}function ke(){return pe().useRpc?.()??ze("useRpc")}function ht(e,t){pe().useRealtime?.(e,t)}function yt(){return pe().useSettings?.()??{values:void 0,isLoading:!0}}function xt(){return pe().useZccContext?.()??{projectId:null,threadId:null}}function St(){return pe().useZccNavigate?.()??ze("useZccNavigate")}function Ne(){return pe().useComposer?.()??ze("useComposer")}function wt(){return pe().useComposerView?.()??ze("useComposerView")}var It="zcc:draft-studio:switch-studio-tab",$e=null;function Tt(e){if($e=e,typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent(It,{detail:{tab:e}}))}catch{}}function an(){let e=$e;return $e=null,e}function dn(e){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=n=>{let o=n.detail;(o?.tab==="studio"||o?.tab==="history")&&($e=null,e(o.tab))};return window.addEventListener(It,t),()=>window.removeEventListener(It,t)}function Et(e,t){if(typeof e=="boolean")return e;if(typeof e=="string"){let n=e.trim().toLowerCase();if(n==="true")return!0;if(n==="false")return!1}return t}function ln(e){let t=e??{};if((t.legacyMicScope==="main"||t.legacyMicScope==="projects")&&t.micVisibility===void 0&&(t.composerMicEnabled===void 0||Et(t.composerMicEnabled,!0)===!0))return t.legacyMicScope;if(t.composerMicEnabled!==void 0||typeof t.micVisibility!="string")return;let n=t.micVisibility.trim().toLowerCase();if(n==="off"||n==="false")return"off";if(n==="main"||n==="projects"||n==="both")return n;if(n==="true")return"both"}function Go(e){let t=e??{};if(t.composerMicEnabled!==void 0)return Et(t.composerMicEnabled,!0);let n=ln(t);return n!=="off"}function cn(e,t){return e.composerMicEnabled?e.legacyMicScope==="main"?!t:e.legacyMicScope==="projects"?t:e.legacyMicScope!=="off":!1}function Rt(e){let t=e??{},n=ln(t),o={showInProjects:Et(t.showInProjects,!0),composerMicEnabled:Go(t)};return(n==="main"||n==="projects")&&(o.legacyMicScope=n),o}var Wo=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/mp4"];var K=class extends Error{code;constructor(t,n){super(n),this.name="RecordingError",this.code=t}};function Yo(e){return Wo.find(t=>e(t))??null}var Ko="audio/webm";function un(){return{getUserMedia:e=>navigator.mediaDevices.getUserMedia(e),createRecorder:(e,t)=>new MediaRecorder(e,t?{mimeType:t}:void 0),isTypeSupported:e=>typeof MediaRecorder<"u"&&MediaRecorder.isTypeSupported(e)}}async function qo(e,t){let n=t&&t!=="default"?t:void 0,o=n?{audio:{deviceId:{exact:n}}}:{audio:!0};try{return await e.getUserMedia(o)}catch(r){let s=r instanceof Error?r.name:"";if(s==="NotAllowedError"||s==="SecurityError")throw new K("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.");if(n&&(s==="OverconstrainedError"||s==="NotFoundError"))try{return await e.getUserMedia({audio:!0})}catch(d){let a=d instanceof Error?d.name:"";if(a==="NotAllowedError"||a==="SecurityError")throw new K("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.")}throw new K("MIC_UNAVAILABLE","No microphone is available. Connect one and try again.")}}function Ct(e){return new Promise((t,n)=>{let o=new FileReader;o.onload=()=>{let r=typeof o.result=="string"?o.result:"";t(r.slice(r.indexOf(",")+1))},o.onerror=()=>n(new K("RECORDING_FAILED","The recording could not be read.")),o.readAsDataURL(e)})}async function Zo(e,t){let n=new Blob(e,{type:t});return{base64:await Ct(n),mimeType:n.type||t}}function Xo(e,t){if(!(e>0&&Number.isFinite(e)))return()=>{};let n=setTimeout(t,e);return()=>clearTimeout(n)}var Jo="That recording is too large to transcribe. Keep dictation shorter and try again.";function Qo(e,t){let n=Math.max(t,e),o=[],r=0,s=!1;return{chunks:o,get overflowed(){return s},add(d){return d.size===0||s?"ignored":r+d.size>n?(s=!0,"overflow"):(o.push(d),r+=d.size,r>=e?"limit-reached":"accepted")}}}function er(e,t){let n=new Promise((o,r)=>{e.onstop=()=>o(),e.onerror=()=>{let s=new K("RECORDING_FAILED","Recording stopped unexpectedly. Try again.");t(s),r(s)}});return n.catch(()=>{}),n}function tr(e,t,n,o){let r=er(e,o);return e.ondataavailable=s=>{let d=t.add(s.data);(d==="limit-reached"||d==="overflow")&&n()},e.start(1e3),r}async function nr(e,t,n,o){try{await e}finally{t()}if(n.overflowed)throw new K("RECORDING_FAILED",Jo);return Zo(n.chunks,o)}function or(e){let t=()=>{};return{stopRecorder(){t(),e.state!=="inactive"&&e.stop()},armTimer(n,o){t=Xo(n,o)}}}function rr(e,t){let n=null;return{attach(o){n=o},detach(){n=null},autoStop(){e();let o=n?.onAutoStop;n&&(n.onAutoStop=void 0),o?.()},fail(o){e(),t();let r=n?.onError;n=null,r?.(o)}}}function ir(e,t,n,o){let r=Qo(o.maxBytes??9437184,o.hardMaxBytes??10485760),{stopRecorder:s,armTimer:d}=or(e),a=rr(s,t);d(o.maxDurationMs??12e4,a.autoStop);let l=tr(e,r,a.autoStop,a.fail),c={onError:o.onError,onAutoStop:o.onAutoStop,async stop(){s();try{return await nr(l,t,r,e.mimeType||n)}finally{a.detach()}},cancel(){s(),t(),a.detach()}};return a.attach(c),c}var me=e=>sr(un(),e);async function sr(e=un(),t={}){let n=await qo(e,t.deviceId),o=ar(n),r=n.getTracks(),s,d=()=>{for(let a of r)s&&a.removeEventListener?.("ended",s);o?.close(),r.forEach(a=>a.stop())};try{let a=Yo(e.isTypeSupported)??Ko,l=e.createRecorder(n,a),c=ir(l,d,a,t);return c.getAudioLevel=()=>o?.level()??null,s=()=>{let p=c.onError;c.cancel(),p?.(new K("MIC_UNAVAILABLE","Microphone disconnected. Check your device and try again."))},r.forEach(p=>p.addEventListener?.("ended",s)),c}catch(a){throw d(),a instanceof K?a:new K("RECORDING_FAILED",a instanceof Error?a.message:"The recording could not be started.")}}function ar(e){let t;try{t=new AudioContext;let n=t.createMediaStreamSource(e),o=t.createAnalyser();o.fftSize=256,n.connect(o);let r=new Uint8Array(o.fftSize),s=t,d=!1;return{level(){if(s.state&&s.state!=="running")return null;o.getByteTimeDomainData(r);let a=r.reduce((l,c)=>l+((c-128)/128)**2,0)/r.length;return Math.min(1,Math.sqrt(a)*5)},close(){d||(d=!0,n.disconnect(),s.close().catch(a=>console.error("Draft Studio audio meter cleanup failed",a)))}}}catch(n){return t&&t.close().catch(o=>console.error("Draft Studio audio meter cleanup failed",o)),console.warn("Draft Studio audio meter unavailable",n),null}}var M=globalThis.__ZCC_HOST_REACT__;var sa=M.Children,aa=M.Component,da=M.Fragment,la=M.StrictMode,ca=M.Suspense,ua=M.cloneElement,pa=M.createContext,ma=M.createElement,fa=M.createRef,ga=M.forwardRef,ba=M.isValidElement,va=M.lazy,ha=M.memo,ya=M.startTransition,x=M.useCallback,xa=M.useContext,Sa=M.useDebugValue,wa=M.useDeferredValue,E=M.useEffect,Ia=M.useId,Ta=M.useImperativeHandle,Ea=M.useInsertionEffect,Ra=M.useLayoutEffect,N=M.useMemo,pn=M.useReducer,S=M.useRef,g=M.useState,Ca=M.useSyncExternalStore,Aa=M.useTransition,Pa=M.version;var U="default";function dr(e){if(typeof e!="string")return U;let t=e.trim().slice(0,256);return!t||t===U?U:t}function lr(e){return typeof e!="string"?"":e.trim().slice(0,200)}function cr(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function ur(e){let t=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;return Number.isFinite(t)?Math.round(Math.min(100,Math.max(0,t))):75}function ie(e){let t=e??{},n=dr(t.micDeviceId);return{micDeviceId:n,micLabel:n===U?"":lr(t.micLabel),soundCuesEnabled:cr(t.soundCuesEnabled),soundCuesVolume:ur(t.soundCuesVolume)}}var Ge="draftStudio.transcribe",fe="draftStudio.status",mn="draftStudio.rephrase",fn="draftStudio.availableModels",ge="draftStudio.settings.get",se="draftStudio.settings.update",gn="draftStudio.history.list",bn="draftStudio.history.star",vn="draftStudio.history.delete",We="draftStudio.history.clear",hn="draftStudio.history.projects",Ye="draftStudio:settingsChanged",Ke="draftStudio:modelsUpdated",yn="draftStudio:historyChanged",q={state:"draftStudio.localWhisper.state",installRuntime:"draftStudio.localWhisper.installRuntime",cancelRuntimeInstall:"draftStudio.localWhisper.cancelRuntimeInstall",setAccelerator:"draftStudio.localWhisper.setAccelerator",downloadModel:"draftStudio.localWhisper.downloadModel",cancelModelDownload:"draftStudio.localWhisper.cancelModelDownload",removeModel:"draftStudio.localWhisper.removeModel",selectModel:"draftStudio.localWhisper.selectModel",start:"draftStudio.localWhisper.start",stop:"draftStudio.localWhisper.stop"};var xn=["standard","grammar","casual","conversational","formal","technical","custom"];var qe="general",ae={general:"General",coding:"Coding / Agent",structured:"Structured (XML)",concise:"Concise"},T={improve:"improve",executive:"executive",spec:"spec",prompt:"prompt",custom:"custom",translate:"translate"},Ie=new Set(Object.values(T)),ka=new Set([T.spec,T.prompt]);function Ze(e){if(Array.isArray(e?.availableSttProviders)){let n=new Set(e.availableSttProviders.filter(o=>typeof o=="string"&&o.length>0));return n.add("system"),Array.from(n)}let t=["system"];return typeof e?.sttProvider=="string"&&e.sttProvider.length>0&&e.sttProvider!=="system"&&e.sttKeyConfigured===!0&&t.push(e.sttProvider),t}var de="draft-studio",Xe="draft-studio",Te="history";function be(e,t){let n=t.trim();return n?e?/\s$/.test(e)?`${e}${n}`:`${e} ${n}`:n:e}var Sn="zcc:draft-studio:audio-prefs:v1";function At(){try{if(typeof localStorage>"u")return null;let e=localStorage.getItem(Sn);if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"||Array.isArray(t)?null:ie(t)}catch{return null}}function ve(){return At()??ie({})}function he(e){let t=ie(e);try{typeof localStorage<"u"&&localStorage.setItem(Sn,JSON.stringify({micDeviceId:t.micDeviceId,micLabel:t.micDeviceId===U?"":t.micLabel,soundCuesEnabled:String(t.soundCuesEnabled),soundCuesVolume:String(t.soundCuesVolume)}))}catch{}return t}var pr="No speech detected.",Pt={phase:"idle",notice:null,error:null};function wn(e,t){switch(t.type){case"START":return e.phase==="idle"||e.phase==="error"?{phase:"starting",notice:null,error:null}:e;case"STARTED":return e.phase==="starting"?{...e,phase:"recording"}:e;case"STOP":return e.phase==="recording"||e.phase==="starting"?{phase:"processing",notice:null,error:null}:e;case"CANCEL":return e.phase==="recording"||e.phase==="starting"?{...Pt}:e;case"SUCCESS":case"NO_SPEECH":return e.phase!=="processing"?e:{phase:"idle",notice:t.type==="NO_SPEECH"?pr:t.notice,error:null};case"CLEAR_NOTICE":return e.notice?{...e,notice:null}:e;case"FAILURE":return{phase:"error",notice:null,error:t.message}}}var Ee="draft-studio";function mr(e){return Ee}function fr(){try{let e=rn;return typeof e=="function"?e:void 0}catch{return}}function gr(){try{return typeof yt=="function"?yt():null}catch{return null}}function Re(){try{return typeof wt=="function"?wt():null}catch{return null}}function Ce(){try{return typeof xt=="function"?xt():null}catch{return null}}function Je(){try{return typeof St=="function"?St():null}catch{return null}}function In(){try{return typeof Ne=="function"?Ne():null}catch{return null}}function br(){try{return typeof ke=="function"?ke():null}catch{return null}}function Tn(e){let t=br(),n=S(t);n.current=t;let o=S(e);return o.current=e,N(()=>({async call(r,s){let d=fr(),a=s!==void 0,l=async()=>{if(!d)throw new Error("Draft Studio RPC is unavailable in this environment.");return a?await d(Ee,r,s):await d(Ee,r)};if(o.current&&o.current!==Ee&&d)return l();let c=n.current;if(c)try{return a?await c.call(r,s):await c.call(r)}catch(p){if(d&&p instanceof Error&&/unknown rpc/i.test(p.message))return l();throw p}return l()}}),[])}function le(e,t){try{typeof ht=="function"&&ht(e,t)}catch{}}function Ae(){let t=gr()?.values,n=Rt(t),[o,r]=g(null);return E(()=>{r(null)},[n.showInProjects,n.composerMicEnabled,n.legacyMicScope]),le(Ye,s=>{s&&typeof s=="object"&&r(Rt(s))}),o??n}async function Qe(e,t){if(typeof vt!="function")throw new Error("Plugin settings API is unavailable in this environment.");await vt(mr(e),t)}var vr={start:[{frequency:523.25,offsetSec:0,durationSec:.11,type:"sine",peakFactor:.9},{frequency:659.25,offsetSec:.075,durationSec:.14,type:"sine",peakFactor:1}],stop:[{frequency:493.88,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85}],complete:[{frequency:659.25,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85},{frequency:783.99,offsetSec:.075,durationSec:.16,type:"sine",peakFactor:1}],error:[{frequency:329.63,offsetSec:0,durationSec:.12,type:"triangle",peakFactor:.9},{frequency:246.94,offsetSec:.095,durationSec:.16,type:"triangle",peakFactor:.9}]},et=null;function hr(){if(typeof window>"u")return null;let e=window.AudioContext??window.webkitAudioContext;return e?((!et||et.state==="closed")&&(et=new e),et):null}function En(e,t,n){let o=e.currentTime,r=vr[t],s=null,d=0;for(let a of r){let l=e.createOscillator(),c=e.createGain(),p=o+a.offsetSec,m=p+a.durationSec,f=a.offsetSec+a.durationSec+.02,b=n*(a.peakFactor??1);f>=d&&(d=f,s=l),l.type=a.type??"sine",l.frequency.setValueAtTime(a.frequency,p),c.gain.setValueAtTime(1e-4,p),c.gain.exponentialRampToValueAtTime(Math.max(2e-4,b),p+.015),c.gain.exponentialRampToValueAtTime(1e-4,m),l.connect(c),c.connect(e.destination),l.start(p),l.stop(m+.02)}return{finalOsc:s,totalDurationSec:d}}function Rn(e,t){let n=Math.ceil(t*1e3)+40;return new Promise(o=>{let r=!1,s=null,d=()=>{r||(r=!0,s!==null&&clearTimeout(s),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("ended",d),o())};if(e&&typeof e.addEventListener=="function")e.addEventListener("ended",d,{once:!0});else if(e&&"onended"in e){let a=e.onended;e.onended=function(l){typeof a=="function"&&a.call(this,l),d()}}s=setTimeout(d,n)})}async function yr(e){if(e.state!=="suspended")return e.state==="running";let t=null;try{return await Promise.race([e.resume(),new Promise(n=>{t=setTimeout(n,750)})]),e.state!=="suspended"}catch{return!1}finally{t!==null&&clearTimeout(t)}}function z(e,t){if(!t.enabled)return null;let n=Math.min(100,Math.max(0,t.volume));if(!Number.isFinite(n)||n<=0)return null;try{let o=hr();if(!o)return null;let r=n/100*.2;if(o.state==="suspended")return(async()=>{if(!await yr(o))return;let{finalOsc:l,totalDurationSec:c}=En(o,e,r);await Rn(l,c)})().catch(()=>{});let{finalOsc:s,totalDurationSec:d}=En(o,e,r);return Rn(s,d)}catch{return null}}var tt=16e3,Cn=44,Le=2,xr="This recording couldn't be prepared for Local Whisper. Try again.",Sr=async(e,t)=>{let o=await new OfflineAudioContext(1,1,t).decodeAudioData(e),r=Array.from({length:o.numberOfChannels},(s,d)=>o.getChannelData(d));return{sampleRate:o.sampleRate,channels:r}};function wr(e){if(e.length===0)return new Float32Array(0);if(e.length===1)return e[0];let t=Math.min(...e.map(o=>o.length)),n=new Float32Array(t);for(let o=0;o<t;o+=1){let r=0;for(let s of e)r+=s[o];n[o]=r/e.length}return n}function Ir(e,t,n){if(!Number.isFinite(t)||!Number.isFinite(n)||t<=0||n<=0)throw new Error("invalid sample rate");if(t===n||e.length===0)return e;let o=t/n,r=Math.max(1,Math.round(e.length/o)),s=new Float32Array(r),d=e.length-1;if(o>1){let a=.45/o,l=Math.max(4,Math.ceil(3*o)),c=2*Math.PI*a,p=Math.PI/(l+1);for(let m=0;m<r;m+=1){let f=m*o,b=Math.max(0,Math.floor(f)-l),w=Math.min(d,Math.ceil(f)+l),v=0,y=0;for(let I=b;I<=w;I+=1){let h=I-f,R=c*h,P=R===0?1:Math.sin(R)/R,C=.5*(1+Math.cos(p*h)),A=P*C;v+=e[I]*A,y+=A}s[m]=y!==0?v/y:0}return s}for(let a=0;a<r;a+=1){let l=a*o,c=Math.min(Math.floor(l),d),p=Math.min(c+1,d),m=l-c;s[a]=e[c]+(e[p]-e[c])*m}return s}async function Tr(e,t,n){if(!Number.isFinite(t)||!Number.isFinite(n)||t<=0||n<=0)throw new Error("invalid sample rate");if(t===n||e.length===0)return e;if(typeof OfflineAudioContext=="function")try{let o=Math.max(1,Math.round(e.length*n/t)),r=new OfflineAudioContext(1,o,n),s=r.createBuffer(1,e.length,t);s.getChannelData(0).set(e);let d=r.createBufferSource();d.buffer=s,d.connect(r.destination),d.start(0);let a=await r.startRendering();if(a.sampleRate===n&&a.length>0)return a.getChannelData(0)}catch{}return Ir(e,t,n)}function Er(e,t){let n=e.length*Le,o=new Uint8Array(Cn+n),r=new DataView(o.buffer),s=(d,a)=>{for(let l=0;l<a.length;l+=1)r.setUint8(d+l,a.charCodeAt(l))};s(0,"RIFF"),r.setUint32(4,36+n,!0),s(8,"WAVE"),s(12,"fmt "),r.setUint32(16,16,!0),r.setUint16(20,1,!0),r.setUint16(22,1,!0),r.setUint32(24,t,!0),r.setUint32(28,t*Le,!0),r.setUint16(32,Le,!0),r.setUint16(34,8*Le,!0),s(36,"data"),r.setUint32(40,n,!0);for(let d=0;d<e.length;d+=1){let a=Math.max(-1,Math.min(1,e[d]));r.setInt16(Cn+d*Le,a<0?a*32768:a*32767,!0)}return o}function Rr(e){let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o+=1)n[o]=t.charCodeAt(o);return n.buffer}async function Cr(e,t=Sr){let n;try{let o=await t(Rr(e.base64),tt);if(!Number.isFinite(o.sampleRate)||o.sampleRate<=0)throw new Error("decoder returned an invalid sample rate");let r=wr(o.channels),s=o.sampleRate===tt?r:await Tr(r,o.sampleRate,tt);n=Er(s,tt)}catch{throw new K("RECORDING_FAILED",xr)}return{base64:await Ct(new Blob([n],{type:"audio/wav"})),mimeType:"audio/wav"}}async function nt(e,t,n=Cr){return(await e.call(fe).catch(()=>null))?.audioFormat==="wav"?n(t):t}var Ar="Draft Studio returned an unexpected response. Try again.",Pr="Dictation failed. Try again.",Dr=4e3;function Mr(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function kr(e){return typeof e=="object"&&e!==null&&!("ok"in e&&"status"in e)}function _e(e,t){if(e==null)return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0};if(e==="global"||typeof e=="object"&&e.kind==="global"){let n=typeof e=="object"?e:null;return{projectId:n?.projectId||void 0,threadId:n?.threadId||void 0}}if(typeof e=="object"){let n="projectId"in e&&e.projectId!==void 0,o="threadId"in e&&e.threadId!==void 0;return{projectId:(n?e.projectId:t?.projectId)||void 0,threadId:(o?e.threadId:t?.threadId)||void 0}}return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0}}async function Nr(e,t,n){let o=await nt(e,t),r=await e.call(Ge,{audio:o.base64,mimeType:o.mimeType,source:"composer",...n.projectId?{projectId:n.projectId}:{},...n.threadId?{threadId:n.threadId}:{},...typeof n.audioDurationMs=="number"?{audioDurationMs:n.audioDurationMs}:{}});if(!Mr(r))throw new Error(Ar);return r}function An(e){return e instanceof Error&&e.message?e.message:Pr}function Pe(e){return{enabled:e.soundCuesEnabled,volume:e.soundCuesVolume}}function Lr(e,t,n,o=ve()){if(!e.ok){z("error",Pe(o)),n({type:"FAILURE",message:e.message});return}if(e.status==="no-speech"){n({type:"NO_SPEECH"});return}z("complete",Pe(o)),t.updateText(s=>be(s,e.text)),t.focus();let r=e.refineNotice?`Inserted the raw transcript. ${e.refineNotice.message}`:"Added to draft.";n({type:"SUCCESS",notice:r})}function _r(e,t,n,o){return t()?(e.onError=r=>{t()&&o(r)},e.onAutoStop=()=>{t()&&n()},e):(e.cancel(),null)}function Or(e,t,n,o,r,s){let d=a=>{z("error",Pe(s())),r({type:"FAILURE",message:An(a)})};return e.then(a=>{if(!a)return null;let l=_r(a,n,o,c=>{t.current=null,d(c)});return l&&(t.current=l),l},a=>(n()&&d(a),null))}function Hr(e,t,n){let o=S(null),r=S(null),s=S(0),d=S(!0),a=x(()=>{s.current++,r.current=null,o.current&&(o.current.cancel(),o.current=null),t({type:"CANCEL"})},[t]);E(()=>(d.current=!0,()=>{d.current=!1,a()}),[a]);let l=x(async()=>{let f=r.current?await r.current:o.current;return o.current=null,f},[]),c=x(async(f,b)=>{let w=++s.current,v=()=>d.current&&s.current===w,y=z("start",Pe(b)),h=Or((async()=>y&&(await y,!v())?null:await(b.micDeviceId!==U?e({deviceId:b.micDeviceId}):e()))(),o,v,f,t,n);r.current=h,await h&&v()&&t({type:"STARTED"}),r.current===h&&(r.current=null)},[t,n,e]),p=x(()=>d.current,[]),m=x(()=>o.current?.getAudioLevel?.()??null,[]);return{start:c,takeSession:l,cancel:a,isMounted:p,getAudioLevel:m}}function Pn({startSession:e=me,noticeDurationMs:t=Dr}={}){let n=Ne(),o=Re(),r=Ce(),s=ke(),d=S(s);d.current=s;let[a,l]=pn(wn,Pt),c=S(a.phase);c.current=a.phase;let p=S(null),m=S(ve()),f=S(null),b=x(()=>m.current,[]),{start:w,takeSession:v,cancel:y,isMounted:I,getAudioLevel:h}=Hr(e,l,b),[R,P]=g(null),[C,A]=g(0),[L,$]=g(!1),Y=S({});Y.current=_e(o?.scope,r),E(()=>{let _=!0;return d.current.call(ge).then(W=>{if(!_||!kr(W))return;let D=he(W);p.current=D,(c.current==="idle"||c.current==="error")&&(m.current=D)}).catch(()=>{}),()=>{_=!1}},[]),E(()=>{if(a.phase!=="recording"){P(null),A(0);return}let _=Date.now();f.current=_;let W=()=>{P(h()),A(Math.floor((Date.now()-_)/1e3))};W();let D=setInterval(W,100);return()=>clearInterval(D)},[h,a.phase]),E(()=>{if(!a.notice)return;let _=setTimeout(()=>{l({type:"CLEAR_NOTICE"})},t);return()=>clearTimeout(_)},[t,a.notice]);let k=x(()=>{l({type:"CLEAR_NOTICE"})},[]),B=x(async()=>{let _=m.current,W=f.current;f.current=null;let D=W!==null?Math.max(0,Date.now()-W):void 0;l({type:"STOP"});let H=await v();if(!(!I()||!H))try{let re=await H.stop();if(!I())return;z("stop",Pe(_));let xe=await Nr(s,re,{...Y.current,audioDurationMs:D});if(!I())return;Lr(xe,n,l,_)}catch(re){if(!I())return;z("error",Pe(_)),l({type:"FAILURE",message:An(re)})}},[n,I,s,v]),G=x(async()=>{let _=At()??p.current??ie({});m.current=_,$(!1),l({type:"START"}),await w(()=>{$(!0),B()},_)},[B,w]),J=x(()=>{a.phase==="recording"||a.phase==="starting"?B():a.phase!=="processing"&&G()},[G,B,a.phase]);return{phase:a.phase,error:a.error,notice:a.notice,level:R,seconds:C,autoStopped:L,onClick:J,cancel:y,clearNotice:k,beginDictation:G,finishDictation:B}}var Dt=`/* Base Container */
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
`;var Dn="zcc-ext-draft-studio-styles";function X(){if(typeof document>"u")return;let e=document.getElementById(Dn);e||(e=document.createElement("style"),e.id=Dn,document.head.appendChild(e)),e.textContent!==Dt&&(e.textContent=Dt)}var Mn=globalThis.__ZCC_HOST_REACT__,F=Mn.Fragment;function i(e,t,n){return Mn.createElement(e,n===void 0?t:{...t,key:n})}var u=i;var Fr="Dictation",Ur={idle:"Start dictation",starting:"Stop dictation",recording:"Stop dictation",processing:"Transcribing",error:"Start dictation"},kn={position:"absolute",width:1,height:1,padding:0,margin:-1,overflow:"hidden",clip:"rect(0, 0, 0, 0)",whiteSpace:"nowrap",border:0};function Nn({startSession:e=me}){let t=Ae(),n=Re(),o=Ce(),r=!!_e(n?.scope,o).projectId;return cn(t,r)?i(Vr,{startSession:e}):null}function Vr({startSession:e=me}){X();let{phase:t,error:n,notice:o,onClick:r,cancel:s,clearNotice:d,level:a,seconds:l,autoStopped:c}=Pn({startSession:e}),p=t==="starting"||t==="recording"||t==="processing",m=t==="idle"&&!!o,f=`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`;return u("div",{className:`ds-mic ds-dictation-pill ds-phase-${t} ${m?"ds-has-notice":""}`,onClick:m?d:void 0,title:m?"Click to dismiss":void 0,children:[i("button",{type:"button",className:`ds-mic-button ds-mic-${t} ${p?"ds-pill-btn-stop":"ds-idle-icon"}`,"aria-label":Fr,"aria-pressed":t==="recording"||t==="starting",title:Ur[t],disabled:t==="processing",onClick:r,style:m?{display:"none"}:void 0,children:t==="idle"||t==="error"?i("svg",{viewBox:"0 0 24 24",width:"16",height:"16","aria-hidden":"true",focusable:"false",children:i("path",{d:"M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0h-2a5 5 0 0 1-10 0H5Zm6 9h2v-3h-2v3Z",fill:"currentColor"})}):t==="processing"?i("span",{className:"ds-mic-spinner","aria-hidden":"true"}):i("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:i("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2.5",fill:"currentColor"})})}),m?u("span",{role:"status",className:"ds-notice-content",children:[i("span",{className:"ds-notice-check",children:"\u2713"}),i("span",{className:"ds-pill-status",children:o})]}):null,t==="starting"?u(F,{children:[u("div",{className:"ds-pill-timer-badge",children:[i("div",{className:"ds-pill-dot ds-pill-dot-starting"}),i("span",{className:"ds-pill-timer-text",children:"0:00"})]}),u("div",{className:"ds-pill-center",role:"status",children:[i("span",{className:"ds-mic-spinner","aria-hidden":"true"}),i("span",{className:"ds-pill-status",children:"Requesting microphone\u2026"})]})]}):null,t==="recording"?u(F,{children:[u("div",{className:"ds-pill-timer-badge",children:[i("div",{className:"ds-pill-dot"}),u("span",{className:"ds-pill-timer-text",children:[i("span",{className:"ds-sr-only",style:kn,children:"Recording "}),f]})]}),u("div",{className:"ds-pill-center",role:"status",children:[a===null?i("span",{className:"ds-sr-only",style:kn,children:"Audio meter unavailable"}):null,i("span",{className:`ds-pill-waveform ${a===null?"animated":""}`,"aria-label":"Microphone audio activity",role:"meter","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":Math.round((a??.3)*100),children:[.4,.7,1,.7,.4].map((b,w)=>i("span",{className:"ds-pill-waveform-bar",style:a!==null?{height:`${Math.max(3,a*b*20)}px`}:void 0},w))}),i("span",{className:"ds-pill-status",children:"Listening..."}),a!==null&&a<.015&&l>=5?i("span",{className:"ds-mic-quiet-warning",children:"No audio detected \u2014 check your microphone."}):null]})]}):null,t==="processing"?u(F,{children:[i("div",{className:"ds-pill-timer-badge",children:i("span",{className:"ds-pill-timer-text",children:f})}),i("div",{className:"ds-pill-center",role:"status",children:u("span",{className:"ds-pill-status",children:[i("span",{className:"ds-mic-spinner","aria-hidden":"true"})," ",c?"Recording limit reached. ":"","Transcribing and refining\u2026"]})})]}):null,t==="starting"||t==="recording"?i("button",{type:"button",className:"ds-mic-cancel ds-pill-btn-cancel",onClick:s,"aria-label":"Cancel recording",title:"Cancel recording",children:i("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:i("path",{d:"M18 6L6 18M6 6l12 12",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round"})})}):null,t==="error"&&n?i("span",{role:"alert",className:"ds-pill-status ds-mic-error",children:n}):null]})}async function ce(e){if(!e)return!1;if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.writeText=="function")try{return await navigator.clipboard.writeText(e),!0}catch{}if(typeof document<"u"){let t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.position="fixed",t.style.top="-9999px",t.style.left="-9999px",t.style.opacity="0";try{if(document.body.appendChild(t),t.focus(),t.select(),document.execCommand("copy"))return!0}catch{}finally{t.parentNode&&t.parentNode.removeChild(t)}}return!1}function Ln(){if(typeof navigator>"u")return"Ctrl+V";let e=navigator,t=e.userAgentData?.platform||e.platform||e.userAgent||"";return/mac|iphone|ipad|ipod/i.test(t)?"\u2318V":"Ctrl+V"}function Br(e){try{e.focus({preventScroll:!0})}catch{e.focus()}}function zr(){if(typeof document>"u"||typeof document.execCommand!="function"||!document.body)return{status:"unavailable"};let e=document.createElement("textarea");e.setAttribute("aria-hidden","true"),e.tabIndex=-1,e.style.position="fixed",e.style.top="-9999px",e.style.left="-9999px",e.style.opacity="0";let t=!1,n="",o=s=>{t=!0,n=s.clipboardData?.getData("text/plain")||s.clipboardData?.getData("text")||""},r=document.activeElement;try{e.addEventListener("paste",o,{once:!0}),document.body.appendChild(e),Br(e);let s=document.execCommand("paste"),d=e.value||n;return d&&d.trim()?{status:"ok",text:d}:s&&t?{status:"empty"}:{status:"unavailable"}}catch{return{status:"unavailable"}}finally{if(e.removeEventListener("paste",o),e.parentNode&&e.parentNode.removeChild(e),r instanceof HTMLElement&&r!==e&&r.isConnected)try{r.focus({preventScroll:!0})}catch{}}}async function _n(){if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.readText=="function")try{let e=await navigator.clipboard.readText();return e&&e.trim()?{status:"ok",text:e}:{status:"empty"}}catch{}return zr()}var ot=[{code:"auto",label:"Detect automatically"},{code:"af",label:"Afrikaans"},{code:"ar",label:"Arabic"},{code:"hy",label:"Armenian"},{code:"az",label:"Azerbaijani"},{code:"eu",label:"Basque"},{code:"be",label:"Belarusian"},{code:"bn",label:"Bengali"},{code:"bs",label:"Bosnian"},{code:"bg",label:"Bulgarian"},{code:"ca",label:"Catalan"},{code:"zh",label:"Chinese"},{code:"hr",label:"Croatian"},{code:"cs",label:"Czech"},{code:"da",label:"Danish"},{code:"nl",label:"Dutch"},{code:"en",label:"English"},{code:"et",label:"Estonian"},{code:"fi",label:"Finnish"},{code:"fr",label:"French"},{code:"gl",label:"Galician"},{code:"ka",label:"Georgian"},{code:"de",label:"German"},{code:"el",label:"Greek"},{code:"gu",label:"Gujarati"},{code:"he",label:"Hebrew"},{code:"hi",label:"Hindi"},{code:"hu",label:"Hungarian"},{code:"is",label:"Icelandic"},{code:"id",label:"Indonesian"},{code:"ga",label:"Irish"},{code:"it",label:"Italian"},{code:"ja",label:"Japanese"},{code:"kn",label:"Kannada"},{code:"kk",label:"Kazakh"},{code:"ko",label:"Korean"},{code:"lv",label:"Latvian"},{code:"lt",label:"Lithuanian"},{code:"mk",label:"Macedonian"},{code:"ms",label:"Malay"},{code:"ml",label:"Malayalam"},{code:"mt",label:"Maltese"},{code:"mr",label:"Marathi"},{code:"ne",label:"Nepali"},{code:"no",label:"Norwegian"},{code:"fa",label:"Persian"},{code:"pl",label:"Polish"},{code:"pt",label:"Portuguese"},{code:"pa",label:"Punjabi"},{code:"ro",label:"Romanian"},{code:"ru",label:"Russian"},{code:"sr",label:"Serbian"},{code:"sk",label:"Slovak"},{code:"sl",label:"Slovenian"},{code:"es",label:"Spanish"},{code:"sw",label:"Swahili"},{code:"sv",label:"Swedish"},{code:"tl",label:"Tagalog"},{code:"ta",label:"Tamil"},{code:"te",label:"Telugu"},{code:"th",label:"Thai"},{code:"tr",label:"Turkish"},{code:"uk",label:"Ukrainian"},{code:"ur",label:"Urdu"},{code:"vi",label:"Vietnamese"},{code:"cy",label:"Welsh"}],ye="en",Mt=ot.filter(e=>e.code!=="auto");function ue(e){if(typeof e!="string")return;let t=e.trim().toLowerCase();if(t)return Mt.find(n=>n.code.toLowerCase()===t||n.label.toLowerCase()===t)}var $r={[T.improve]:"Improve writing",[T.executive]:"Summarize",[T.spec]:"Technical spec",[T.prompt]:"AI prompt",[T.custom]:"Custom",[T.translate]:"Translate"},Gr={standard:"Standard",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom"},rt={composer:"Composer",home:"Home",studio:"Draft Studio"},kt={system:"Zana Voice","local-whisper":"Local Whisper","google-gemini":"Google Gemini",google:"Google Gemini",openai:"OpenAI",anthropic:"Anthropic",assistant:"Zana Assistant"};function On(e){if(e.presetId===T.translate||e.targetLanguage){let o=e.targetLanguage?ue(e.targetLanguage)?.label??e.targetLanguage:null;return o?`Translate \xB7 ${o}`:"Translate"}if(e.presetId===T.prompt||e.promptStyle){let o=e.promptStyle?ae[e.promptStyle]??e.promptStyle:null;return o?`AI prompt \xB7 ${o}`:"AI prompt"}let t=e.presetId?$r[e.presetId]:null,n=e.tone?Gr[e.tone]??e.tone:null;return t==="Improve writing"&&n?`Improve \xB7 ${n}`:t||(n?`Refinement \xB7 ${n}`:"Refinement")}function it(e){return e.kind==="dictation"?"Dictation":e.kind==="dictation_cleanup"?e.presetId||e.targetLanguage||e.promptStyle?`Dictation + ${On(e)}`:"Dictation + Cleanup":On(e)}function st(e){if(e===null||!Number.isFinite(e)||e<0)return null;if(e<1e3)return`${Math.round(e)}ms`;let t=Math.round(e/1e3);if(t<60)return`${t}s`;let n=Math.floor(t/60),o=t%60;return`${n}m ${String(o).padStart(2,"0")}s`}function Hn(e,t=Date.now()){let n=Math.max(0,Math.floor((t-e)/1e3));if(n<60)return"Just now";let o=Math.floor(n/60);if(o<60)return`${o}m ago`;let r=Math.floor(o/60);if(r<24)return`${r}h ago`;try{return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}catch{return`${Math.floor(r/24)}d ago`}}function jn(e){try{return new Date(e).toLocaleString(void 0,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return String(e)}}function Fn(e,t=Date.now()){let n=new Date(t);n.setHours(0,0,0,0);let o=new Date(n.getTime()-864e5),r={Today:[],Yesterday:[],Earlier:[]};for(let s of e)s.createdAt>=n.getTime()?r.Today.push(s):s.createdAt>=o.getTime()?r.Yesterday.push(s):r.Earlier.push(s);return["Today","Yesterday","Earlier"].filter(s=>r[s].length>0).map(s=>({label:s,entries:r[s]}))}function Nt(e){let t=e.trim();return`${t?t.split(/\s+/).length:0} words \xB7 ${e.length} chars`}var Wr=globalThis.__ZCC_HOST_REACT_DOM__;var Lt=Wr?.createPortal;var Yr=new Set(["Shift","Control","Alt","Meta","AltGraph","CapsLock","NumLock","ScrollLock"]);function Vn(){let e=typeof document<"u"?document.activeElement:null;if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement)return{kind:"input",element:e,start:e.selectionStart,end:e.selectionEnd};if(typeof window>"u"||typeof window.getSelection!="function")return{kind:"none"};let t=window.getSelection();return!t||t.rangeCount===0?{kind:"none"}:{kind:"dom",anchorNode:t.anchorNode,anchorOffset:t.anchorOffset,focusNode:t.focusNode,focusOffset:t.focusOffset,text:t.toString()}}function Kr(e,t){return e.kind!==t.kind?!1:e.kind==="input"?e.element===t.element&&e.start===t.start&&e.end===t.end:e.kind==="dom"?e.anchorNode===t.anchorNode&&e.anchorOffset===t.anchorOffset&&e.focusNode===t.focusNode&&e.focusOffset===t.focusOffset&&e.text===t.text:!0}function qr(e){let t=e.nativeEvent;return t.button===2||(t.buttons&2)!==0||t.pointerType==="mouse"||t.pointerType==="touch"||t.pointerType==="pen"}function Zr(e,t){if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement){let r=e.selectionStart??0,s=e.selectionEnd??0;return r!==s?e.value.slice(r,s):""}if(typeof window>"u"||typeof window.getSelection!="function")return"";let n=window.getSelection();if(!n||n.isCollapsed||n.rangeCount===0)return"";let o=n.toString();if(!o)return"";if(t){let r=n.anchorNode?t.contains(n.anchorNode):!1,s=n.focusNode?t.contains(n.focusNode):!1;if(!r&&!s)return""}return o}function Bn(e){return e.key==="ArrowDown"||e.key==="ArrowUp"||e.key==="Tab"&&!e.shiftKey}function Xr(e,t,n){return!(t||Yr.has(e.key)||n&&Bn(e))}function Jr(e,t,n){let o=()=>{t()||n(!1)},r=()=>{t()||Kr(e,Vn())||n(!1)};return document.addEventListener("input",o,!0),document.addEventListener("selectionchange",r),()=>{document.removeEventListener("input",o,!0),document.removeEventListener("selectionchange",r)}}function Qr(e,t,n,o=!1,r){E(()=>{if(!e)return;let s=()=>!!(t.current&&t.current.contains(document.activeElement)),d=()=>!!(r?.current&&r.current.contains(document.activeElement)),a=f=>{t.current&&!t.current.contains(f.target)&&n(!1)},l=f=>{f.key==="Escape"?(f.preventDefault(),n(!0)):o&&Xr(f,s(),d())&&n(!1)},c=f=>{let b=f.target;b&&(t.current?.contains(b)||r?.current?.contains(b)||n(!1))},p=()=>n(!1);document.addEventListener("mousedown",a),document.addEventListener("keydown",l),document.addEventListener("focusin",c),window.addEventListener("scroll",p,!0),window.addEventListener("blur",p);let m=o?Jr(Vn(),s,n):void 0;return()=>{document.removeEventListener("mousedown",a),document.removeEventListener("keydown",l),document.removeEventListener("focusin",c),window.removeEventListener("scroll",p,!0),window.removeEventListener("blur",p),m?.()}},[e,t,n,o,r])}function ei(e){e&&e.isConnected&&typeof e.focus=="function"&&e.focus({preventScroll:!0})}function at(e){let[t,n]=g(null),o=S(null),r=S(null),s=S(e?.onCopied),d=S(e?.onCopyFailed);s.current=e?.onCopied,d.current=e?.onCopyFailed;let a=x((p=!1)=>{let m=r.current;r.current=null,n(null),p&&ei(m)},[]),l=x(p=>{let m=Zr(p.target,p.currentTarget);if(!m){r.current=null,n(null);return}p.preventDefault(),p.stopPropagation();let f=typeof document<"u"?document.activeElement:null,b=f instanceof HTMLElement&&f!==document.body?f:p.target instanceof HTMLElement?p.target:p.currentTarget;r.current=b,n({x:p.clientX,y:p.clientY,text:m,openedByPointer:qr(p),sourceElement:b})},[]),c=x(async()=>{if(!t)return;let p=t.text;a(!0),await ce(p)?s.current?.():d.current?.()},[a,t]);return Qr(!!t,o,a,!!t?.openedByPointer,r),{menu:t,menuRef:o,closeMenu:a,handleContextMenu:l,handleCopySelection:c}}var Un=8,ti=156,ni=44,oi=1024,ri=768;function ii(e){let t=typeof window<"u"&&window.innerWidth>0?window.innerWidth:oi,n=typeof window<"u"&&window.innerHeight>0?window.innerHeight:ri;return{left:Math.max(Un,Math.min(e.x,t-ti)),top:Math.max(Un,Math.min(e.y,n-ni))}}function si({buttonRef:e,onCopy:t}){return u("button",{ref:e,type:"button",role:"menuitem",className:"ds-context-menu-item",onClick:t,children:[i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z"})}),i("span",{children:"Copy"})]})}function dt({menu:e,menuRef:t,onCopy:n}){let o=S(null);if(E(()=>{if(!e)return;if(!e.openedByPointer){o.current?.focus({preventScroll:!0});return}let a=l=>{Bn(l)&&(t.current&&t.current.contains(document.activeElement)||!e.sourceElement||!e.sourceElement.contains(document.activeElement)||(l.preventDefault(),o.current?.focus({preventScroll:!0})))};return document.addEventListener("keydown",a),()=>document.removeEventListener("keydown",a)},[e,t]),!e)return null;let{left:r,top:s}=ii(e),d=i("div",{ref:t,className:"ds-context-menu",role:"menu","aria-label":"Selection actions",style:{left:r,top:s},onMouseDown:a=>a.preventDefault(),children:i(si,{buttonRef:o,onCopy:n})});return typeof Lt=="function"&&typeof document<"u"&&document.body?Lt(d,document.body):d}function zn(e){return e?e.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]+/gu)||[]:[]}var $n=1200;function lt(e,t){if(!e&&!t)return[];if(e===t)return[{type:"unchanged",text:e}];if(!e)return[{type:"added",text:t}];if(!t)return[{type:"removed",text:e}];let n=zn(e),o=zn(t),r=n.length,s=o.length;if(r>$n||s>$n)return[{type:"removed",text:e},{type:"added",text:t}];let d=s+1,a=new Uint32Array((r+1)*d);for(let f=1;f<=r;f++){let b=f*d,w=(f-1)*d,v=n[f-1];for(let y=1;y<=s;y++)if(v===o[y-1])a[b+y]=a[w+(y-1)]+1;else{let I=a[b+(y-1)],h=a[w+y];a[b+y]=I>h?I:h}}let l=[],c=r,p=s;for(;c>0||p>0;){let f=c*d,b=(c-1)*d;c>0&&p>0&&n[c-1]===o[p-1]?(l.push({type:"unchanged",text:n[c-1]}),c--,p--):p>0&&(c===0||a[f+(p-1)]>=a[b+p])?(l.push({type:"added",text:o[p-1]}),p--):c>0&&(p===0||a[f+(p-1)]<a[b+p])&&(l.push({type:"removed",text:n[c-1]}),c--)}l.reverse();let m=[];for(let f of l)m.length>0&&m[m.length-1].type===f.type?m[m.length-1].text+=f.text:m.push({...f});return m}function ai({rawText:e,outputText:t,onContextMenu:n}){let o=N(()=>lt(e,t),[t,e]);return u("div",{className:"ds-history-text-card",children:[i("div",{className:"ds-pane-header",children:i("span",{className:"ds-pane-title",children:"Word Diff (Raw \u2192 Refined)"})}),i("div",{className:"ds-history-text-body","data-testid":"history-diff-view",onContextMenu:n,children:o.map((r,s)=>i("span",{className:r.type==="added"?"ds-diff-added":r.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:r.text},s))})]})}function di({entry:e,hasDistinctOutput:t,onContextMenu:n}){let o=e.kind==="refinement"?"Original Input":t?"Raw Transcript":"Transcript";return u(F,{children:[t?u("div",{className:"ds-history-text-card",children:[u("div",{className:"ds-pane-header",children:[i("span",{className:"ds-pane-title",children:"Refined Output"}),i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Nt(e.outputText)})]}),i("div",{className:"ds-history-text-body",onContextMenu:n,children:e.outputText})]}):null,u("div",{className:"ds-history-text-card",children:[u("div",{className:"ds-pane-header",children:[i("span",{className:"ds-pane-title",children:o}),i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Nt(e.rawText)})]}),i("div",{className:"ds-history-text-body",onContextMenu:n,children:e.rawText})]})]})}function li({customPrompt:e,onContextMenu:t}){return u("div",{className:"ds-history-text-card",children:[i("div",{className:"ds-pane-header",children:i("span",{className:"ds-pane-title",children:"Custom Instructions"})}),i("div",{className:"ds-history-text-body",style:{fontSize:12,color:"var(--ds-text-muted)"},onContextMenu:t,children:e})]})}function Gn({entry:e,hasDistinctOutput:t,showDiff:n,onStatusNotice:o}){let r=at({onCopied:()=>o?.("Selected text copied to clipboard!"),onCopyFailed:()=>o?.("Failed to copy to clipboard.")});return u(F,{children:[e.customPrompt?i(li,{customPrompt:e.customPrompt,onContextMenu:r.handleContextMenu}):null,n&&t?i(ai,{rawText:e.rawText,outputText:e.outputText,onContextMenu:r.handleContextMenu}):i(di,{entry:e,hasDistinctOutput:t,onContextMenu:r.handleContextMenu}),i(dt,{menu:r.menu,menuRef:r.menuRef,onCopy:()=>void r.handleCopySelection()})]})}function ci({entry:e,projectName:t,onOpenThread:n}){let o=st(e.audioDurationMs),r=st(e.processingDurationMs);return u(F,{children:[u("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"},children:[u("div",{className:"ds-history-meta-row",children:[i("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:it(e)}),i("span",{className:"ds-source-badge",children:rt[e.source]??e.source}),t?i("span",{className:"ds-badge ds-badge-project",children:t}):null,i("span",{children:jn(e.createdAt)})]}),e.threadId&&n?i("button",{type:"button",className:"ds-btn",style:{padding:"4px 9px",fontSize:11},onClick:()=>n(e.threadId),children:"Open thread"}):null]}),u("div",{className:"ds-history-meta-row",children:[e.sttProvider?u("span",{className:"ds-pill",children:["STT: ",kt[e.sttProvider]??e.sttProvider,e.sttModel?` (${e.sttModel})`:""]}):null,e.llmProvider?u("span",{className:"ds-pill",children:["LLM: ",kt[e.llmProvider]??e.llmProvider,e.llmModel?` (${e.llmModel})`:""]}):null,o?u("span",{className:"ds-pill",children:["Recorded: ",o]}):null,r?u("span",{className:"ds-pill",children:["Processed: ",r]}):null]})]})}function ui({entry:e,primaryText:t,hasDistinctOutput:n,showDiff:o,copiedTarget:r,onToggleDiff:s,onCopyText:d,onLoadIntoStudio:a,onInsertIntoComposer:l,onToggleStar:c,onDelete:p}){return u("div",{className:"ds-history-actions-bar",children:[i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:()=>a(e),children:"Load into Studio"}),i("button",{type:"button",className:"ds-btn",onClick:()=>l(t),children:"Insert into Composer"}),i("button",{type:"button",className:"ds-btn",onClick:()=>d(t,"output"),children:r==="output"?"Copied":n?"Copy Output":"Copy"}),n?u(F,{children:[i("button",{type:"button",className:"ds-btn",onClick:()=>d(e.rawText,"raw"),children:r==="raw"?"Copied Raw":"Copy Raw"}),i("button",{type:"button",className:"ds-btn","aria-pressed":o,onClick:s,children:o?"View Clean":"View Diff"})]}):null,u("button",{type:"button",className:"ds-btn","aria-pressed":e.starred,onClick:()=>c(e),children:[i("span",{className:e.starred?"ds-star-active":void 0,children:e.starred?"\u2605":"\u2606"}),i("span",{children:e.starred?"Starred":"Star"})]}),i("button",{type:"button",className:"ds-btn ds-btn-danger",style:{marginLeft:"auto"},onClick:()=>p(e),children:"Delete"})]})}function Wn({entry:e,projectName:t,showDiff:n,onToggleDiff:o,onCopyText:r,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l,onOpenThread:c,onStatusNotice:p,copiedTarget:m}){let f=e.rawText!==e.outputText,b=e.outputText||e.rawText;return u("section",{className:"ds-history-detail-pane","aria-label":"Activity details",children:[u("div",{className:"ds-history-detail-header",children:[i(ci,{entry:e,projectName:t,onOpenThread:c}),i(ui,{entry:e,primaryText:b,hasDistinctOutput:f,showDiff:n,copiedTarget:m,onToggleDiff:o,onCopyText:r,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l})]}),e.refineNotice?u("div",{role:"status",style:{padding:"8px 12px",borderRadius:6,background:"rgba(234, 179, 8, 0.1)",border:"1px solid rgba(234, 179, 8, 0.3)",color:"#fde047",fontSize:12},children:["Cleanup fallback: ",e.refineNotice.message]}):null,i(Gn,{entry:e,hasDistinctOutput:f,showDiff:n,onStatusNotice:p})]})}var _t=`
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
`;var Yn=50,pi=180;function mi(e){let[t,n]=g(""),[o,r]=g(""),[s,d]=g("all"),[a,l]=g("all"),[c,p]=g(!1),[m,f]=g(e?"project":"all"),[b,w]=g("");E(()=>{f(e?"project":"all"),w("")},[e]),E(()=>{let h=setTimeout(()=>r(t.trim()),pi);return()=>clearTimeout(h)},[t]);let v=e?m==="project"?e:null:b||null,y=!!(o||s!=="all"||a!=="all"||c||b),I=x(()=>{n(""),r(""),d("all"),l("all"),p(!1),w("")},[]);return{searchInput:t,setSearchInput:n,debouncedQuery:o,typeFilter:s,setTypeFilter:d,sourceFilter:a,setSourceFilter:l,starredOnly:c,setStarredOnly:p,scopeMode:m,setScopeMode:f,selectedProjectFilter:b,setSelectedProjectFilter:w,effectiveProjectId:v,hasActiveFilters:y,resetFilters:I}}function fi(e){let[t,n]=g([]),o=x(()=>{e.current.call(hn).then(s=>{s&&Array.isArray(s.projects)&&n(s.projects)}).catch(()=>{})},[e]);E(()=>{o()},[o]);let r=N(()=>new Map(t.map(s=>[s.id,s.name])),[t]);return{projects:t,projectNameById:r,loadProjects:o}}function gi(e,t,n,o,r){return x(async s=>{try{let d=await e.current.call(bn,{id:s.id,starred:!s.starred});if(!d?.ok||!d.entry){r?.("Could not update star status.");return}t&&!d.entry.starred?(n(a=>a.filter(l=>l.id!==s.id)),o(a=>Math.max(0,a-1))):n(a=>a.map(l=>l.id===s.id?d.entry:l))}catch{r?.("Could not update star status.")}},[r,e,n,o,t])}function bi(e,t,n,o){return x(async r=>{try{let s=await e.current.call(vn,{id:r.id});if(!s?.ok||!s.deleted){o?.("Could not delete history entry.");return}t(d=>d.filter(a=>a.id!==r.id)),n(d=>Math.max(0,d-1)),o?.("History entry deleted.")}catch{o?.("Could not delete history entry.")}},[o,e,t,n])}function vi(e,t,n,o){let[r,s]=g(!1),d=x(async a=>{s(!0);try{let l=await e.current.call(We,{projectId:t,includeStarred:a});if(!l?.ok){o?.("Could not clear history.");return}o?.(l.deletedCount===0?"No matching entries were cleared.":`Cleared ${l.deletedCount} history ${l.deletedCount===1?"entry":"entries"}.`),await n()}catch{o?.("Could not clear history.")}finally{s(!1)}},[t,o,n,e]);return{clearing:r,clearHistory:d}}function hi(e,t){let[n,o]=g([]),[r,s]=g(0),[d,a]=g(!1),[l,c]=g(!0),[p,m]=g(!0),[f,b]=g(!0),[w,v]=g(!1),[y,I]=g(null),h=S(0),R=x(async(P={})=>{let C=++h.current,A=P.append===!0;A?v(!0):b(!0),I(null);try{let L=await e.current.call(gn,{query:t.query||void 0,type:t.type,source:t.source,projectId:t.projectId,starredOnly:t.starredOnly,limit:P.limit??Yn,offset:P.offset??0});if(h.current!==C)return;let $=Array.isArray(L?.entries)?L.entries:[];o(Y=>A?[...Y,...$]:$),s(typeof L?.total=="number"?L.total:$.length),a(!!L?.hasMore),c(L?.historyEnabled!==!1),m(L?.storageAvailable!==!1)}catch(L){if(h.current!==C)return;I(L instanceof Error?L.message:"Could not load activity history.")}finally{h.current===C&&(b(!1),v(!1))}},[t.projectId,t.query,t.source,t.starredOnly,t.type,e]);return{entries:n,setEntries:o,total:r,setTotal:s,hasMore:d,historyEnabled:l,storageAvailable:p,loading:f,loadingMore:w,error:y,fetchEntries:R}}function yi({entriesRef:e,starredOnly:t,setEntries:n,setTotal:o,fetchEntries:r,loadProjects:s}){le(yn,d=>{let a=d&&typeof d=="object"?d:{},l=Math.max(Yn,e.current.length);if(a.action==="deleted"&&typeof a.id=="string"){if(!e.current.some(c=>c.id===a.id))return;n(c=>c.filter(p=>p.id!==a.id)),o(c=>Math.max(0,c-1));return}if(a.action==="starred"&&typeof a.id=="string"&&typeof a.starred=="boolean"){let c=e.current.some(p=>p.id===a.id);t&&a.starred&&!c?r({offset:0,limit:l,append:!1}):c&&t&&!a.starred?(n(p=>p.filter(m=>m.id!==a.id)),o(p=>Math.max(0,p-1))):c&&n(p=>p.map(m=>m.id===a.id?{...m,starred:a.starred}:m));return}if(a.action==="settingsChanged"){r({offset:0,limit:l,append:!1});return}r({offset:0,limit:l,append:!1}),(!a.action||a.action==="recorded"||a.action==="cleared"||a.action==="pruned")&&s()})}function Kn({rpc:e,projectId:t,onStatusNotice:n}){let o=S(e);o.current=e;let r=mi(t),{projects:s,projectNameById:d,loadProjects:a}=fi(o),[l,c]=g(null),p=hi(o,{query:r.debouncedQuery,type:r.typeFilter,source:r.sourceFilter,projectId:r.effectiveProjectId,starredOnly:r.starredOnly}),m=S(p.entries);m.current=p.entries;let f=x(()=>p.fetchEntries({offset:0,append:!1}),[p.fetchEntries]);E(()=>{f()},[f]),yi({entriesRef:m,starredOnly:r.starredOnly,setEntries:p.setEntries,setTotal:p.setTotal,fetchEntries:p.fetchEntries,loadProjects:a});let b=gi(o,r.starredOnly,p.setEntries,p.setTotal,n),w=bi(o,p.setEntries,p.setTotal,n),{clearing:v,clearHistory:y}=vi(o,r.effectiveProjectId,f,n),I=N(()=>p.entries.length===0?null:p.entries.find(h=>h.id===l)??p.entries[0],[p.entries,l]);return{...r,...p,clearing:v,toggleStar:b,deleteEntry:w,clearHistory:y,projects:s,projectNameById:d,selectedEntry:I,setSelectedId:c}}var xi=`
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
`;function Si({projectId:e,scopeMode:t,onScopeModeChange:n,selectedProjectFilter:o,onSelectedProjectFilterChange:r,projects:s}){return e?u("div",{className:"ds-segmented",role:"group","aria-label":"Project scope",children:[i("button",{type:"button",className:`ds-segmented-btn ${t==="project"?"active":""}`,"aria-pressed":t==="project",onClick:()=>n("project"),children:"This project"}),i("button",{type:"button",className:`ds-segmented-btn ${t==="all"?"active":""}`,"aria-pressed":t==="all",onClick:()=>n("all"),children:"All activity"})]}):s.length===0?null:u("select",{className:"ds-select",style:{width:"auto",minWidth:130},"aria-label":"Filter by project",value:o,onChange:d=>r(d.target.value),children:[i("option",{value:"",children:"All projects"}),s.map(d=>i("option",{value:d.id,children:d.name},d.id))]})}function wi({search:e,onSearchChange:t,typeFilter:n,onTypeFilterChange:o,sourceFilter:r,onSourceFilterChange:s,starredOnly:d,onStarredToggle:a,projectId:l,scopeMode:c,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,effectiveProjectId:b,projects:w,total:v,onRequestClear:y}){let I=b?"Clear project history":"Clear all";return u("div",{className:"ds-history-toolbar",children:[u("div",{className:"ds-history-search-wrap",children:[i("input",{type:"search",className:"ds-history-search","aria-label":"Search history",placeholder:"Search dictations & refinements\u2026",value:e,onChange:h=>t(h.target.value)}),e?i("button",{type:"button",className:"ds-history-search-clear","aria-label":"Clear search",onClick:()=>t(""),children:"\xD7"}):null]}),i("div",{className:"ds-segmented",role:"group","aria-label":"Activity type filter",children:[{id:"all",label:"All"},{id:"dictation",label:"Dictations"},{id:"refinement",label:"Refinements"}].map(h=>i("button",{type:"button",className:`ds-segmented-btn ${n===h.id?"active":""}`,"aria-pressed":n===h.id,onClick:()=>o(h.id),children:h.label},h.id))}),u("select",{className:"ds-select",style:{width:"auto",minWidth:120},"aria-label":"Filter by source",value:r,onChange:h=>s(h.target.value),children:[i("option",{value:"all",children:"All sources"}),i("option",{value:"composer",children:"Composer"}),i("option",{value:"home",children:"Home"}),i("option",{value:"studio",children:"Draft Studio"})]}),i(Si,{projectId:l,scopeMode:c,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,projects:w}),u("button",{type:"button",className:`ds-btn ${d?"ds-btn-primary":""}`,"aria-pressed":d,onClick:a,children:[i("span",{children:d?"\u2605":"\u2606"}),i("span",{children:"Starred"})]}),u("div",{style:{marginLeft:"auto",display:"flex",alignItems:"center",gap:8},children:[i("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:v===1?"1 entry":`${v} entries`}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:v===0,onClick:y,children:I})]})]})}function Ii({onOpenSettings:e}){return u("div",{className:"ds-history-banner",role:"status",children:[i("span",{children:"History recording is paused. New dictations and refinements will not be saved."}),i("button",{type:"button",className:"ds-btn",style:{padding:"3px 9px",fontSize:11},onClick:e,children:"Open Settings"})]})}function Ti({heading:e,includeStarred:t,clearing:n,onIncludeStarredChange:o,onCancel:r,onConfirm:s}){return u("div",{className:"ds-history-confirm-bar",role:"alertdialog","aria-label":"Confirm clear history",children:[u("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[i("strong",{children:e}),u("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[i("input",{type:"checkbox",checked:t,onChange:d=>o(d.target.checked)}),i("span",{children:"Also delete starred entries"})]})]}),u("div",{style:{display:"flex",gap:6},children:[i("button",{type:"button",className:"ds-btn",disabled:n,onClick:r,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:n,onClick:s,children:n?"Clearing\u2026":"Confirm Clear"})]})]})}function Ei({storageAvailable:e,error:t,loading:n,hasActiveFilters:o,onRetry:r,onResetFilters:s}){return e?t?i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",role:"alert",children:[i("div",{style:{fontSize:14,fontWeight:600},children:"Could not load history"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:t}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Retry"})]})}):n?i("div",{className:"ds-empty-state",children:i("span",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Loading activity history\u2026"})}):i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[i("div",{style:{fontSize:14,fontWeight:600},children:o?"No matching history entries":"No activity recorded yet"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:o?"Try clearing your search or adjusting filters to see more entries.":"Dictate from any composer or Draft Studio \u2014 or refine text in Studio \u2014 and it will appear here automatically."}),o?i("button",{type:"button",className:"ds-btn",onClick:s,children:"Reset filters"}):null]})}):i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[i("div",{style:{fontSize:14,fontWeight:600},children:"History storage is unavailable"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Draft Studio needs host database storage to save and browse dictation history."})]})})}function Ri({entry:e,isSelected:t,projectName:n,onSelect:o}){let r=(e.outputText||e.rawText).trim();return u("button",{type:"button",className:`ds-history-row ${t?"selected":""}`,"aria-current":t?"true":void 0,onClick:o,children:[u("div",{className:"ds-history-row-top",children:[u("div",{className:"ds-history-row-badges",children:[i("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:it(e)}),i("span",{className:"ds-source-badge",children:rt[e.source]??e.source})]}),e.starred?i("span",{className:"ds-star-active","aria-label":"Starred",children:"\u2605"}):null]}),i("div",{className:"ds-history-snippet",children:r}),u("div",{className:"ds-history-row-meta",children:[i("span",{children:Hn(e.createdAt)}),n?i("span",{children:n}):null]})]})}function Ci({entries:e,selectedId:t,projectNameById:n,scopeMode:o,hasMore:r,loadingMore:s,onSelect:d,onLoadMore:a}){let l=N(()=>Fn(e),[e]);return u("aside",{className:"ds-history-list-pane","aria-label":"Activity history list",children:[l.map(c=>u("div",{children:[i("div",{className:"ds-history-group-header",children:c.label}),c.entries.map(p=>{let m=o==="all"&&p.projectId?n.get(p.projectId)??p.projectId:null;return i(Ri,{entry:p,isSelected:t===p.id,projectName:m,onSelect:()=>d(p.id)},p.id)})]},c.label)),r?i("div",{style:{padding:12,textAlign:"center"},children:i("button",{type:"button",className:"ds-btn",disabled:s,onClick:a,children:s?"Loading\u2026":"Load more"})}):null]})}function qn({rpc:e,projectId:t,onLoadIntoStudio:n,onInsertIntoComposer:o,onOpenSettings:r,onStatusNotice:s}){let d=Je(),a=Kn({rpc:e,projectId:t,onStatusNotice:s}),l=a.selectedEntry?.id??null,[c,p]=g(null),[m,f]=g(null),b=S(null),[w,v]=g(!1),[y,I]=g(!1),h=l!==null&&c===l,R=l!==null&&m?.entryId===l?m.target:null;E(()=>()=>{b.current&&clearTimeout(b.current)},[]);let P=k=>{p(null),f(null),a.setSelectedId(k)},C=async(k,B)=>{let G=a.selectedEntry?.id??null;if(!await ce(k)){s?.("Failed to copy to clipboard.");return}G&&(f({entryId:G,target:B}),b.current&&clearTimeout(b.current),b.current=setTimeout(()=>f(_=>_?.entryId===G&&_.target===B?null:_),2e3)),s?.(B==="raw"?"Raw text copied to clipboard.":"Text copied to clipboard.")},A=async()=>{let k=y;v(!1),I(!1),await a.clearHistory(k)},L=!a.storageAvailable||!!a.error||a.loading||a.entries.length===0,$=a.selectedEntry?.projectId?a.projectNameById.get(a.selectedEntry.projectId)??a.selectedEntry.projectId:null,Y=a.effectiveProjectId?t&&a.scopeMode==="project"?"Clear history for this project?":`Clear history for ${a.projectNameById.get(a.effectiveProjectId)??a.effectiveProjectId}?`:"Clear all activity history?";return u("div",{className:"ds-history-shell","data-testid":"ds-history-view",children:[i("style",{children:xi}),a.historyEnabled?null:i(Ii,{onOpenSettings:r}),i(wi,{search:a.searchInput,onSearchChange:a.setSearchInput,typeFilter:a.typeFilter,onTypeFilterChange:a.setTypeFilter,sourceFilter:a.sourceFilter,onSourceFilterChange:a.setSourceFilter,starredOnly:a.starredOnly,onStarredToggle:()=>a.setStarredOnly(k=>!k),projectId:t,scopeMode:a.scopeMode,onScopeModeChange:a.setScopeMode,selectedProjectFilter:a.selectedProjectFilter,onSelectedProjectFilterChange:a.setSelectedProjectFilter,effectiveProjectId:a.effectiveProjectId,projects:a.projects,total:a.total,onRequestClear:()=>{I(!1),v(!0)}}),w?i(Ti,{heading:Y,includeStarred:y,clearing:a.clearing,onIncludeStarredChange:I,onCancel:()=>v(!1),onConfirm:()=>void A()}):null,L?i(Ei,{storageAvailable:a.storageAvailable,error:a.error,loading:a.loading,hasActiveFilters:a.hasActiveFilters,onRetry:()=>void a.fetchEntries(),onResetFilters:a.resetFilters}):u("div",{className:"ds-history-split",children:[i(Ci,{entries:a.entries,selectedId:a.selectedEntry?.id??null,projectNameById:a.projectNameById,scopeMode:a.scopeMode,hasMore:a.hasMore,loadingMore:a.loadingMore,onSelect:P,onLoadMore:()=>void a.fetchEntries({offset:a.entries.length,append:!0})}),a.selectedEntry?i(Wn,{entry:a.selectedEntry,projectName:$,showDiff:h,onToggleDiff:()=>p(k=>l!==null&&k!==l?l:null),onCopyText:(k,B)=>void C(k,B),onLoadIntoStudio:n,onInsertIntoComposer:o,onToggleStar:k=>void a.toggleStar(k),onDelete:k=>void a.deleteEntry(k),onOpenThread:typeof d?.toThread=="function"?k=>d.toThread(k):void 0,onStatusNotice:s,copiedTarget:R}):null]})]})}var Zn="zcc:draft-studio:studio-draft:v1";function Ot(e){return e?`${Zn}:project:${e}`:Zn}var ee=[{id:"standard",label:"Standard",desc:"Fix grammar & clarity while keeping your natural tone and length."},{id:"grammar",label:"Grammar only",desc:"Fix only grammar, spelling, and punctuation without rewording or changing tone."},{id:"casual",label:"Casual",desc:"Relaxed, everyday phrasing \u2014 natural without sounding stiff."},{id:"conversational",label:"Conversational",desc:"Warm, natural, and easy to read \u2014 like speaking clearly."},{id:"formal",label:"Professional",desc:"Polished, respectful phrasing for emails, PRs, or stakeholders."},{id:"technical",label:"Technical",desc:"Precise, unambiguous engineering phrasing without fluff."}],te=[{id:"general",label:ae.general,desc:"Adaptive Markdown prompt that scales structure to task complexity."},{id:"coding",label:ae.coding,desc:"Actionable engineering prompt with context, constraints, and verification."},{id:"structured",label:ae.structured,desc:"Modular XML-tagged template with clean section delimiters."},{id:"concise",label:ae.concise,desc:"Compact, direct outcome-first prompt without decorative templates."}],He=[{id:T.improve,title:"Improve writing",icon:"\u2728",desc:"Fix grammar, phrasing & punctuation without extending length.",tone:"standard"},{id:T.executive,title:"Summarize",icon:"\u26A1",desc:"Condense into punchy bullet points.",instruction:"Summarize the core request into crisp, high-level executive bullet points.",tone:"formal"},{id:T.spec,title:"Create a technical spec",icon:"\u{1F4D0}",desc:"Format with Goals, Context, Steps.",instruction:"Transform into a structured technical spec with ## Goal, ## Architecture, and ## Implementation Steps.",tone:"technical"}],ct=[...He,{id:T.prompt,title:"Create an AI prompt",icon:"\u2726",desc:"Turn rough notes into a clear, structured AI prompt."},{id:T.translate,title:"Translate",icon:"\u{1F310}",desc:"Translate draft into another language."},{id:T.custom,title:"Custom instructions",icon:"\u2318",desc:"Describe any rewrite rule."}];function Ht(e,t){switch(e){case T.improve:return t?"Improving...":"Improve text";case T.executive:return t?"Summarizing...":"Summarize";case T.spec:return t?"Creating spec...":"Create spec";case T.prompt:return t?"Creating prompt...":"Create prompt";case T.custom:return t?"Running...":"Run instructions";case T.translate:return t?"Translating...":"Translate";default:return t?"Transforming...":"Transform text"}}function jt(e,t,n,o=ae[qe]){switch(e){case T.improve:return`\u2B07 Improve writing \xB7 ${t}`;case T.prompt:return`\u2B07 Create an AI prompt \xB7 ${o}`;case T.translate:return`\u2B07 Translate \xB7 ${ue(n)?.label??n}`;case T.custom:return"\u2B07 Custom instructions";default:return`\u2B07 ${He.find(r=>r.id===e)?.title??"Refine pipeline"}`}}var Xn={system:"Host STT",openai:"OpenAI","google-gemini":"Google Gemini","local-whisper":"Local Whisper"};function ne(e){return e==="openai"||e==="google-gemini"}var Ft=[{id:"google-gemini",label:"Google Gemini"},{id:"local-whisper",label:"Local Whisper (on this device)"},{id:"openai",label:"OpenAI (Whisper)"},{id:"system",label:"System (Zana Voice)"}],Jn=[{id:"assistant",displayName:"Zana Assistant",models:[{id:"assistant",key:"assistant",label:"Default Assistant (Host Agent)",providerId:"assistant"}]}],Ut=[1500,3e3];var pt="::";function je(e,t){return`${e}${pt}${t}`}function Vt(e){let t=e.trim(),n=t?t.split(/\s+/).length:0;return`${n} ${n===1?"word":"words"}`}function Bt(e){let t=Math.floor(e/60),n=Math.floor(e%60);return`${t}:${String(n).padStart(2,"0")}`}var ut={inputText:"",outputText:"",historyEntryId:null,resultHistoryEntryId:null,selectedProviderId:"assistant",selectedModelId:"assistant",userManuallySelected:!1,sttProvider:"system",sttModel:"",selectedPresetId:T.improve,selectedToneId:"standard",selectedPromptStyle:"general",targetLanguage:ye,customPrompt:""};function Qn(e){return typeof e=="string"&&e.trim()?e.trim():null}function Ai(e){let t=T.improve,n="standard",o="general";return e.selectedPresetId==="polish"?t=T.improve:e.selectedPresetId==="chat"?(t=T.improve,n="conversational"):typeof e.selectedPresetId=="string"&&Ie.has(e.selectedPresetId)&&(t=e.selectedPresetId),typeof e.selectedToneId=="string"&&ee.some(r=>r.id===e.selectedToneId)&&(n=e.selectedToneId),typeof e.selectedPromptStyle=="string"&&te.some(r=>r.id===e.selectedPromptStyle)&&(o=e.selectedPromptStyle),{selectedPresetId:t,selectedToneId:n,selectedPromptStyle:o}}function eo(e){if(!e)return ut;let t=JSON.parse(e);if(!t||typeof t!="object"||Array.isArray(t))return ut;let n=t,o=typeof n.inputText=="string"?n.inputText:"",r=typeof n.outputText=="string"?n.outputText:"",s=Qn(n.historyEntryId),d=o.trim()?s:null,a=r.trim()?n.resultHistoryEntryId!==void 0?Qn(n.resultHistoryEntryId):s:null,{selectedPresetId:l,selectedToneId:c,selectedPromptStyle:p}=Ai(n);return{inputText:o,outputText:r,historyEntryId:d,resultHistoryEntryId:a,selectedProviderId:typeof n.selectedProviderId=="string"&&n.selectedProviderId||"assistant",selectedModelId:typeof n.selectedModelId=="string"&&n.selectedModelId||"assistant",userManuallySelected:n.userManuallySelected===!0,sttProvider:typeof n.sttProvider=="string"&&n.sttProvider||"system",sttModel:typeof n.sttModel=="string"?n.sttModel:"",selectedPresetId:l,selectedToneId:c,selectedPromptStyle:p,targetLanguage:ue(n.targetLanguage)?.code??ye,customPrompt:typeof n.customPrompt=="string"?n.customPrompt:""}}function Pi(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Zm7 13 1.1 2.9L23 19l-2.9 1.1L19 23l-1.1-2.9L15 19l2.9-1.1L19 15Z"})})}function mt(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"})})}function to(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2"})})}function Di(){return i("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:i("path",{d:"M19 11h-2a5 5 0 0 1-.82 2.75l1.46 1.46A6.96 6.96 0 0 0 19 11Zm-4 .17V5a3 3 0 0 0-5.88-.82L15 10.06v1.11ZM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.44 2.63l1.64 1.64A4.96 4.96 0 0 1 12 16a5 5 0 0 1-5-5H5a7 7 0 0 0 6 6.92V21h2v-3.08a6.9 6.9 0 0 0 3.44-1.3l3.29 3.29L21 18.64 4.27 3Z"})})}function no({showProjectBadge:e}){return u(F,{children:[u("span",{className:"ds-header-title",children:[i("span",{className:"ds-header-title-mark","aria-hidden":"true",children:i(Pi,{})}),i("span",{children:"Draft Studio"})]}),e?i("span",{className:"ds-badge ds-badge-project",children:"Project"}):null]})}function Mi({settingsOpen:e,activeTab:t,onSelectTab:n}){let o=r=>!e&&t===r;return u("nav",{className:"ds-header-nav",role:"tablist","aria-label":"Draft Studio views",children:[i("button",{type:"button",role:"tab","aria-selected":o("studio"),className:`ds-header-tab ${o("studio")?"active":""}`,onClick:()=>n("studio"),children:"Studio"}),i("button",{type:"button",role:"tab","aria-selected":o("history"),className:`ds-header-tab ${o("history")?"active":""}`,onClick:()=>n("history"),children:"History"})]})}function oo({projectId:e,settingsOpen:t,activeTab:n,headerActions:o,onSelectTab:r,onToggleSettings:s}){return u("header",{className:"ds-header",children:[u("div",{className:"ds-header-left",children:[i(no,{showProjectBadge:!!e}),i("span",{className:"ds-header-divider","aria-hidden":"true"}),i(Mi,{settingsOpen:t,activeTab:n,onSelectTab:r})]}),u("div",{className:"ds-header-actions",children:[i("button",{type:"button",className:"ds-btn ds-btn-ghost","aria-pressed":t,onClick:s,children:"Settings"}),o]})]})}function ro({onCancel:e,onConfirm:t}){return u("div",{className:"ds-overwrite-banner",role:"alertdialog","aria-label":"Confirm overwrite studio draft",children:[i("span",{children:"Replace your current Studio draft with this history entry?"}),u("div",{className:"ds-overwrite-actions",children:[i("button",{type:"button",className:"ds-btn",onClick:e,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:t,children:"Replace Draft"})]})]})}function io({pluginId:e,headerActions:t,reenablingProjectTab:n,reenableError:o,onReenable:r}){return u("div",{className:"ds-container",children:[i("style",{children:Oe}),u("header",{className:"ds-header",children:[i("div",{className:"ds-header-left",children:i(no,{showProjectBadge:!0})}),t?i("div",{className:"ds-header-actions",children:t}):null]}),i("div",{className:"ds-empty-state","data-testid":"ds-project-hidden-notice",children:u("div",{className:"ds-empty-card",children:[i("div",{className:"ds-empty-icon",children:i(Di,{})}),i("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is hidden in projects"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:"You disabled the project tab in Draft Studio plugin settings. Re-enable it anytime to use project-scoped drafts here."}),o?i("div",{role:"alert",style:{fontSize:11,color:"var(--ds-danger)"},children:o}):null,e?i("button",{type:"button",className:"ds-btn ds-btn-primary",disabled:n,onClick:r,children:n?"Enabling\u2026":"Enable Draft Studio in Projects"}):null]})})]})}function ki(e,t){return e==="system"?"Uses host Zana voice transcription without an API key.":e==="local-whisper"?"Transcribes on this device. Manage runtime and models in Settings.":t?`Using direct ${e==="openai"?"OpenAI Whisper":"Google Gemini"}.`:"Requires an API key in Zana Settings."}function so(e,t,n,o){if(e.currentTarget.disabled||t.length===0)return;let r=null;if(e.key==="ArrowRight"||e.key==="ArrowDown"?r=(n+1)%t.length:e.key==="ArrowLeft"||e.key==="ArrowUp"?r=(n-1+t.length)%t.length:e.key==="Home"?r=0:e.key==="End"&&(r=t.length-1),r===null)return;e.preventDefault(),o(t[r].id),e.currentTarget.parentElement?.querySelectorAll('[role="radio"]')?.[r]?.focus()}function Ni({sttProvider:e,sttModel:t,sttKeyConfigured:n,visibleSttOptions:o,isCurrentSttAvailable:r,isStarting:s,isRecording:d,isTranscribing:a,recordingSeconds:l,audioLevel:c,onToggleDictation:p,onSttProviderChange:m,onSttModelChange:f}){let b=Xn[e]??e,w=a?"Transcribing\u2026":s?"Starting\u2026":d?Bt(l):b;return u("div",{className:"ds-ins-section",children:[u("div",{className:"ds-ins-label-row",children:[i("span",{className:"ds-ins-label",children:"Voice dictation"}),i("span",{className:"ds-ins-substatus",children:w})]}),u("div",{className:"ds-voice-card",children:[u("button",{type:"button",className:`ds-mic-trigger ${d?"live":""}`,onClick:p,disabled:a||s,"aria-label":a?"Transcribing audio":s?"Starting dictation":d?"Stop dictation":"Start dictation",title:a?"Transcribing...":s?"Starting...":d?"Stop dictation":`Dictate (${b})`,children:[a||s?i("span",{className:"ds-spin","aria-hidden":"true",children:"\u25CC"}):d?i(to,{}):i(mt,{}),i("span",{children:a?"Transcribing\u2026":s?"Starting\u2026":d?"Stop dictation":"Start dictation"})]}),d?u("div",{className:"ds-recline","aria-live":"polite",children:[i("span",{children:Bt(l)}),i("div",{className:"ds-meter-bar",children:i("div",{className:"ds-meter-fill",style:{width:`${Math.min(100,(c??.1)*100)}%`}})}),u("span",{children:["Listening \u2014 ",b]})]}):a?i("div",{className:"ds-transcribing-line","aria-live":"polite",children:u("span",{children:["Transcribing audio with ",b,"..."]})}):null,u("div",{className:"ds-field-group",children:[i("label",{htmlFor:"ds-stt-provider-select",className:"ds-field-label",children:"Speech Provider"}),u("select",{id:"ds-stt-provider-select",className:"ds-select","aria-label":"Speech-to-text provider",value:r?e:"",onChange:y=>m(y.target.value),disabled:s||d||a,children:[r?null:i("option",{value:"",disabled:!0,hidden:!0,children:`${b} (Not configured)`}),o.map(y=>i("option",{value:y.id,children:y.label},y.id))]})]}),ne(e)&&r?u("div",{className:"ds-field-group",children:[i("label",{htmlFor:"ds-stt-model-input",className:"ds-field-label",children:"Speech Model (Optional)"}),i("input",{id:"ds-stt-model-input",className:"ds-select","aria-label":"Speech-to-text model",placeholder:"Provider default",value:t,onChange:y=>f(y.target.value),disabled:s||d||a})]}):null,i("div",{className:"ds-popover-hint",children:ki(e,n)})]})]})}function Li({selectedPresetId:e,isRefining:t,onSelectPreset:n}){let o=ct.some(r=>r.id===e);return u("div",{className:"ds-ins-section",children:[i("span",{className:"ds-ins-label",id:"ds-transform-label",children:"Transform"}),i("div",{className:"ds-preset-list",role:"radiogroup","aria-labelledby":"ds-transform-label",children:ct.map((r,s)=>{let d=e===r.id;return u("button",{type:"button",role:"radio","aria-checked":d,tabIndex:d||!o&&s===0?0:-1,className:`ds-preset-card${d?" active":""}`,onClick:()=>n(r.id),onKeyDown:a=>so(a,ct,s,n),disabled:t,children:[i("span",{className:"ds-preset-icon","aria-hidden":"true",children:r.icon}),u("span",{children:[i("div",{className:"ds-preset-title",children:r.title}),i("div",{className:"ds-preset-desc",children:r.desc})]})]},r.id)})})]})}function ao({labelId:e,label:t,options:n,selectedId:o,disabled:r,onSelect:s}){let d=n.some(a=>a.id===o);return u("div",{className:"ds-ins-section",children:[i("span",{className:"ds-ins-label",id:e,children:t}),i("div",{className:"ds-tone-grid",role:"radiogroup","aria-labelledby":e,children:n.map((a,l)=>{let c=o===a.id;return i("button",{type:"button",role:"radio","aria-checked":c,tabIndex:c||!d&&l===0?0:-1,className:`ds-tone-chip${c?" active":""}`,onClick:()=>s(a.id),onKeyDown:p=>so(p,n,l,s),disabled:r,title:a.desc,children:a.label},a.id)})})]})}function _i({selectedPromptStyle:e,isRefining:t,onSelectPromptStyle:n}){return i(ao,{labelId:"ds-prompt-style-label",label:"Prompt style",options:te,selectedId:e,disabled:t,onSelect:n})}function Oi({selectedPresetId:e,selectedToneId:t,selectedPromptStyle:n,targetLanguage:o,customPrompt:r,customPromptInputRef:s,isRefining:d,onSelectTone:a,onSelectPromptStyle:l,onTargetLanguageChange:c,onCustomPromptChange:p}){return e===T.improve?i(ao,{labelId:"ds-tone-label",label:"Tone",options:ee,selectedId:t,disabled:d,onSelect:a}):e===T.prompt?i(_i,{selectedPromptStyle:n,isRefining:d,onSelectPromptStyle:l}):e===T.translate?u("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-translate-lang-select",className:"ds-ins-label",children:"Target language"}),i("select",{id:"ds-translate-lang-select",className:"ds-select","aria-label":"Target language",value:o,onChange:m=>c(m.target.value),disabled:d,children:Mt.map(m=>i("option",{value:m.code,children:m.label},m.code))})]}):e===T.custom?u("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-custom-prompt-input",className:"ds-ins-label",children:"Instructions"}),i("textarea",{id:"ds-custom-prompt-input",ref:s,rows:3,className:"ds-custom-prompt-input","aria-label":"Custom instructions",placeholder:"Describe how to transform this draft...",value:r,onChange:m=>p(m.target.value),disabled:d})]}):null}function Hi({providerOptions:e,selectedGroupedModelValue:t,hasAnyModels:n,isRefining:o,isLoadingModels:r,lastUsedModel:s,autoCleanupEnabled:d,activeModelSummary:a,onModelChange:l,onRefreshModels:c,onToggleAutoCleanup:p}){return u("div",{className:"ds-ins-section",children:[i("label",{htmlFor:"ds-model-select",className:"ds-ins-label",children:"Model"}),u("div",{className:"ds-model-row",title:s?`Last refined: ${s}`:void 0,children:[i("select",{id:"ds-model-select",className:"ds-select","aria-label":"Refinement model",value:t,onChange:m=>l(m.target.value),disabled:o||!n,children:n?e.filter(m=>m.models.length>0).map(m=>i("optgroup",{label:`${m.displayName}${m.isComposerMatch?" \u2605":""}`,children:m.models.map(f=>u("option",{value:je(m.id,f.key||f.id),children:[f.label,f.isComposerMatch?" \u2605":""]},je(m.id,f.key||f.id)))},m.id)):i("option",{value:"",children:"No models available"})}),i("button",{type:"button",className:"ds-refresh-btn",onClick:c,disabled:r||o,"aria-label":"Refresh models",title:r?"Refreshing models...":"Refresh models",children:r?"\u2026":"\u21BB"})]}),u("label",{className:"ds-autoclean-toggle",children:[i("input",{type:"checkbox","aria-label":"Auto-cleanup mic dictations",checked:d,onChange:m=>p(m.target.checked)}),i("span",{children:d&&a?`Auto-cleanup mic dictations (${a})`:"Auto-cleanup mic dictations"})]})]})}function lo(e){let t=e.selectedPresetId===T.translate?"Translate draft into the selected language":e.selectedPresetId===T.prompt?"Turn draft into a ready-to-use AI prompt (Ctrl+Enter)":"Transform draft (Ctrl+Enter)";return u("aside",{className:"ds-inspector","aria-label":"Studio Controls",children:[u("div",{className:"ds-inspector-scroll",children:[i(Ni,{sttProvider:e.sttProvider,sttModel:e.sttModel,sttKeyConfigured:e.sttKeyConfigured,visibleSttOptions:e.visibleSttOptions,isCurrentSttAvailable:e.isCurrentSttAvailable,isStarting:e.isStarting,isRecording:e.isRecording,isTranscribing:e.isTranscribing,recordingSeconds:e.recordingSeconds,audioLevel:e.audioLevel,onToggleDictation:e.onToggleDictation,onSttProviderChange:e.onSttProviderChange,onSttModelChange:e.onSttModelChange}),i(Li,{selectedPresetId:e.selectedPresetId,isRefining:e.isRefining,onSelectPreset:e.onSelectPreset}),i(Oi,{selectedPresetId:e.selectedPresetId,selectedToneId:e.selectedToneId,selectedPromptStyle:e.selectedPromptStyle,targetLanguage:e.targetLanguage,customPrompt:e.customPrompt,customPromptInputRef:e.customPromptInputRef,isRefining:e.isRefining,onSelectTone:e.onSelectTone,onSelectPromptStyle:e.onSelectPromptStyle,onTargetLanguageChange:e.onTargetLanguageChange,onCustomPromptChange:e.onCustomPromptChange}),i(Hi,{providerOptions:e.providerOptions,selectedGroupedModelValue:e.selectedGroupedModelValue,hasAnyModels:e.hasAnyModels,isRefining:e.isRefining,isLoadingModels:e.isLoadingModels,lastUsedModel:e.lastUsedModel,autoCleanupEnabled:e.autoCleanupEnabled,activeModelSummary:e.activeModelSummary,onModelChange:e.onModelChange,onRefreshModels:e.onRefreshModels,onToggleAutoCleanup:e.onToggleAutoCleanup})]}),u("div",{className:"ds-inspector-foot",children:[u("button",{type:"button",className:`ds-btn ds-btn-primary ds-run-btn${e.isRefining?" is-loading":""}`,onClick:e.onRefine,disabled:!e.canRefine,"aria-busy":e.isRefining||void 0,title:t,children:[e.isRefining?i("span",{className:"ds-run-spinner","aria-hidden":"true"}):null,i("span",{children:Ht(e.selectedPresetId,e.isRefining)}),e.isRefining?null:i("kbd",{className:"ds-kbd",children:"Ctrl \u21B5"})]}),i("button",{type:"button",className:"ds-btn ds-btn-insert",onClick:e.onInsertIntoComposer,disabled:!e.hasInputOrOutput,title:"Append current text directly into Zana Composer",children:e.hasOutput?"Insert result into composer":"Insert draft into composer"})]})]})}function co({dictationError:e,showMissingKeyBanner:t,modelErrorMessage:n,sttProvider:o,onSwitchToSystemStt:r}){return!e&&!t&&!n?null:u("div",{className:"ds-banner-stack",children:[e?u("div",{className:"ds-banner ds-banner-error",role:"alert",children:[i("span",{children:e}),ne(o)?i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Switch to System (Zana Voice)"}):null]}):null,t?u("div",{className:"ds-banner ds-banner-warn",role:"status",children:[u("span",{children:["API key required for direct ",o==="openai"?"OpenAI Whisper":"Google Gemini"," speech-to-text. Add it in Zana Settings or switch to Zana Voice."]}),i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:r,children:"Switch to System (Zana Voice)"})]}):null,n?i("div",{className:"ds-banner ds-banner-warn",role:"status",children:i("span",{children:n})}):null]})}function zt({insertNotice:e,statusNotice:t,idleText:n="Ready",className:o="ds-panel-foot"}){return u("footer",{className:o,children:[i("span",{className:"ds-foot-status",children:e?i("span",{className:"ds-notice-success",role:"status",children:e}):t?i("span",{className:"ds-notice",role:"status",children:t}):n}),i("span",{className:"ds-foot-hint",children:"Right-click selection to copy"})]})}function uo({inputText:e,isCopiedInput:t,textareaRef:n,onChange:o,onPaste:r,onCopy:s,onClear:d,onContextMenu:a}){let l=N(()=>Vt(e),[e]);return u("section",{className:"ds-panel ds-panel-draft","aria-labelledby":"ds-draft-heading",children:[u("div",{className:"ds-panel-head",children:[u("div",{className:"ds-panel-title-group",children:[i("span",{className:"ds-panel-dot","aria-hidden":"true"}),i("h2",{id:"ds-draft-heading",className:"ds-pane-title",children:"Draft"}),i("span",{className:"ds-word-pill",children:l})]}),u("div",{className:"ds-pane-actions",children:[i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:r,title:"Paste from clipboard into draft","aria-label":"Paste into input draft",children:"Paste"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Copy draft","aria-label":"Copy raw input",children:t?"Copied":"Copy"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Clear draft","aria-label":"Clear draft",children:"Clear"})]})]}),i("textarea",{ref:n,className:"ds-textarea ds-draft-textarea",placeholder:"Type, paste, or dictate from the panel on the right...",value:e,onChange:c=>o(c.target.value),onContextMenu:a,"aria-label":"Raw Input Text"})]})}function ji({diffTokens:e,onContextMenu:t}){return i("div",{className:"ds-output-view","aria-label":"Refined output diff",onContextMenu:t,children:e.map((n,o)=>i("span",{className:n.type==="added"?"ds-diff-added":n.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:n.text},o))})}function Fi({outputText:e,wordCount:t,showDiff:n,isCopiedOutput:o,onSetShowDiff:r,onReplaceInput:s,onCopy:d,onClear:a}){return u("div",{className:"ds-panel-head",children:[u("div",{className:"ds-panel-title-group",children:[i("span",{className:"ds-panel-dot","aria-hidden":"true"}),i("h2",{id:"ds-result-heading",className:"ds-pane-title",children:"Result"}),i("span",{className:"ds-word-pill",children:t})]}),u("div",{className:"ds-pane-actions",children:[u("span",{className:"ds-seg",role:"group","aria-label":"Result view",children:[i("button",{type:"button","aria-pressed":!n,onClick:()=>r(!1),children:"Clean"}),i("button",{type:"button","aria-pressed":n,disabled:!e,onClick:()=>r(!0),children:"Changes"})]}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Move result into draft for another pass",children:"Use as draft"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Copy result","aria-label":"Copy refined output",children:o?"Copied":"Copy"}),e?i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:a,title:"Clear result","aria-label":"Clear result",children:"Clear"}):null]})]})}function Ui({outputText:e,showDiff:t,diffTokens:n,onChange:o,onContextMenu:r}){return t&&e?i(ji,{diffTokens:n,onContextMenu:r}):i("textarea",{className:"ds-textarea ds-result-textarea",placeholder:"Your improved, structured, translated text or AI prompt will appear here...",value:e,onChange:s=>o(s.target.value),onContextMenu:r,"aria-label":"Refined output"})}function po(e){let t=N(()=>Vt(e.outputText),[e.outputText]);return u("section",{className:"ds-panel ds-panel-result","aria-labelledby":"ds-result-heading",children:[i(Fi,{outputText:e.outputText,wordCount:t,showDiff:e.showDiff,isCopiedOutput:e.isCopiedOutput,onSetShowDiff:e.onSetShowDiff,onReplaceInput:e.onReplaceInput,onCopy:e.onCopy,onClear:e.onClear}),i(Ui,{outputText:e.outputText,showDiff:e.showDiff,diffTokens:e.diffTokens,onChange:e.onChange,onContextMenu:e.onContextMenu}),i(zt,{insertNotice:e.insertNotice,statusNotice:e.statusNotice,idleText:e.lastUsedModel?`Last refined \xB7 ${e.lastUsedModel}`:"Ready"})]})}var Vi=500,Bi=5e3;function $t(e){return e>=1e3**3?`${(e/1e3**3).toFixed(1)} GB`:`${Math.round(e/1e3**2)} MB`}function Gt(e){return e==="metal"?"Metal GPU":e==="vulkan"?"Vulkan GPU":"CPU"}function zi(e){let t=e.find(n=>n!=="cpu");return t==="vulkan"?"Use Vulkan GPU acceleration when supported, with automatic CPU fallback.":t==="metal"?"Use Apple Metal GPU acceleration when supported, or switch to CPU.":"Choose which hardware backend Local Whisper uses for transcription."}function $i(e){return e.runtime.status==="installing"||e.server.state==="starting"||e.models.some(t=>t.status==="downloading")}function Gi(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function Wi(e){let[t,n]=g(null),[o,r]=g(null),[s,d]=g(null),a=S(!0),l=x(f=>{if(a.current){if(!Gi(f)){r("Local Whisper returned an unexpected response.");return}f.state&&n(f.state),r(f.ok?null:f.message)}},[]),c=x(()=>e.call(q.state).then(l,()=>a.current&&r("Could not load Local Whisper status.")),[e,l]),p=x(async(f,b,w)=>{d(f);try{l(await e.call(b,w))}catch{a.current&&r("Local Whisper request failed. Try again.")}finally{a.current&&d(null)}},[e,l]);E(()=>(a.current=!0,c(),()=>{a.current=!1}),[c]);let m=t?$i(t):!1;return E(()=>{let f=setInterval(()=>void c(),m?Vi:Bi);return()=>clearInterval(f)},[m,c]),{state:t,error:o,pending:s,run:p}}function Wt({tone:e}){return i("span",{"aria-hidden":"true",style:{width:9,height:9,borderRadius:"50%",marginTop:4,flex:"none",background:{ok:"var(--ds-success)",warn:"var(--ds-warn)",err:"var(--ds-danger)",busy:"var(--ds-accent)",idle:"var(--ds-text-muted)"}[e]}})}function mo({value:e,label:t}){let n=Math.round(e*100);return i("div",{role:"progressbar","aria-label":t,"aria-valuenow":n,"aria-valuemin":0,"aria-valuemax":100,style:{height:5,minWidth:80,background:"var(--ds-bg-hover)",borderRadius:3,overflow:"hidden"},children:i("div",{style:{width:`${n}%`,height:"100%",background:"var(--ds-accent)"}})})}var Fe={display:"flex",gap:10,alignItems:"flex-start",padding:"10px 12px",borderRadius:6,border:"1px solid var(--ds-border)"},oe={color:"var(--ds-text-muted)",fontSize:11};function Yi(e){let{runtime:t,server:n,activeModelId:o}=e,r=t.accelerator?` \xB7 ${Gt(t.accelerator)}`:"";if(t.status==="not-installed"){let s=t.requirements.length>0?`requires ${t.requirements.join(", ")}`:"no extra components";return{tone:"idle",title:"Runtime not installed",detail:`whisper.cpp ${t.version}${r} \xB7 ${s}`,action:{label:"Install runtime",method:q.installRuntime,primary:!0}}}return t.status==="installing"?{tone:"busy",title:`Installing runtime\u2026 ${Math.round((t.progress??0)*100)}%`,detail:"Verifying the download as it arrives.",action:{label:"Cancel",method:q.cancelRuntimeInstall}}:n.state==="running"?{tone:"ok",title:"Running",detail:`Model ${n.modelId}${r} \xB7 on this device (127.0.0.1) \xB7 managed by Draft Studio`,action:{label:"Stop",method:q.stop}}:n.state==="starting"?{tone:"busy",title:"Starting\u2026",detail:`Loading model ${n.modelId}.`}:n.state==="crashed"?{tone:"err",title:"Stopped unexpectedly",detail:`Exit code ${n.exitCode??"unknown"}. Logs contain no audio or transcripts.`,action:{label:"Restart",method:q.start,primary:!0}}:o?{tone:"warn",title:"Stopped",detail:`Starts automatically when you dictate.${r}`,action:{label:"Start",method:q.start}}:{tone:"warn",title:"Runtime installed",detail:`Download a model below and choose Use to start.${r}`}}function Ki({model:e,state:t,pending:n,onRun:o}){let r=t.activeModelId===e.id,s=t.runtime.status==="installed"&&!r,d=p=>`${p}:${e.id}`,a={modelId:e.id},l=null,c;return e.status==="downloading"?(l=u(F,{children:[i(mo,{value:e.progress??0,label:`Downloading ${e.label}`}),u("span",{style:oe,children:[Math.round((e.progress??0)*100),"% of ",$t(e.sizeBytes)]})]}),c=i("button",{type:"button",className:"ds-btn",onClick:()=>o(d("cancel"),q.cancelModelDownload,a),children:"Cancel"})):e.status==="available"?c=u("button",{type:"button",className:"ds-btn",disabled:n===d("download"),onClick:()=>o(d("download"),q.downloadModel,a),children:["Download ",$t(e.sizeBytes)]}):(l=r?i("span",{className:"ds-tag",children:"Active"}):n===d("use")?i("span",{className:"ds-tag",children:"Loading\u2026"}):i("span",{className:"ds-tag",children:"Installed"}),c=u(F,{children:[s&&i("button",{type:"button",className:"ds-btn",disabled:n!==null,onClick:()=>o(d("use"),q.selectModel,a),children:"Use"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:r||n!==null,title:r?"Choose another model before removing this one":void 0,"aria-label":`Remove ${e.label}`,onClick:()=>o(d("remove"),q.removeModel,a),children:"Remove"})]})),u("tr",{style:r?{background:"color-mix(in srgb, var(--ds-accent) 10%, transparent)"}:void 0,children:[u("td",{style:{padding:"8px 6px"},children:[i("strong",{children:e.label})," ",e.recommended&&i("span",{className:"ds-tag",children:"Recommended"})]}),u("td",{style:{padding:"8px 6px",...oe},children:[$t(e.sizeBytes)," disk",e.memoryEstimate?u(F,{children:[i("br",{}),e.memoryEstimate," RAM"]}):null]}),i("td",{style:{padding:"8px 6px"},children:i("div",{style:{display:"flex",flexDirection:"column",gap:4},children:l})}),i("td",{style:{padding:"8px 6px",textAlign:"right",whiteSpace:"nowrap"},children:i("div",{style:{display:"inline-flex",gap:6},children:c})})]})}function qi(e,t){let n=e==="local-whisper";return n&&t==="none"?{offline:!0,text:"Audio and text stay on this device."}:n?{offline:!1,text:"Audio stays on this device. Cleanup sends the transcript to your selected cleanup model."}:{offline:!1,text:"Audio leaves this device for transcription."}}function fo({rpc:e,sttProvider:t,llmProvider:n,onApplyPreset:o,onReadyChange:r}){let{state:s,error:d,pending:a,run:l}=Wi(e),c=!!(s?.platform.supported&&s.runtime.status==="installed"&&s.activeModelId!==null),p=S(null),m=S(r);m.current=r,E(()=>{s&&(p.current!==null&&p.current!==c&&m.current?.(c),p.current=c)},[s,c]);let f=s?.runtime.availableAccelerators??[],b=a!==null||s?.runtime.status==="installing"||s?.server.state==="starting";return u("section",{className:"ds-pane",style:{flex:"none"},"aria-labelledby":"ds-lw-title",children:[i(Zi,{state:s,ready:c}),u("div",{style:{display:"flex",flexDirection:"column",gap:14,padding:14},children:[i("p",{style:{...oe,margin:0},children:"Transcribe on this device. Audio is never sent anywhere when Local Whisper is the speech provider."}),(d||s?.lastError)&&i("div",{role:"alert",style:{...Fe,borderColor:"var(--ds-danger)",color:"var(--ds-danger)",fontSize:12},children:d??s?.lastError?.message}),s&&!s.platform.supported&&u("div",{style:Fe,children:[i(Wt,{tone:"err"}),u("div",{children:[i("strong",{children:"Not available on this computer"}),i("div",{style:oe,children:s.platform.message})]})]}),s?.platform.supported&&i(es,{state:s,pending:a,onRun:l}),s?.platform.supported&&f.length>1&&i(Xi,{accelerator:s.runtime.accelerator,availableAccelerators:f,disabled:b,onSelect:w=>l(`accel:${w}`,q.setAccelerator,{accelerator:w})}),s?.platform.supported&&i(Ji,{state:s,pending:a,onRun:l}),i(Qi,{sttProvider:t,llmProvider:n,onApplyPreset:o})]})]})}function Zi({state:e,ready:t}){return u("div",{className:"ds-pane-header",children:[i("h2",{id:"ds-lw-title",className:"ds-pane-title",style:{margin:0},children:"Local Whisper"}),u("div",{style:{display:"inline-flex",gap:6,alignItems:"center"},children:[e?.platform.supported&&e.runtime.accelerator&&i("span",{className:"ds-tag",children:Gt(e.runtime.accelerator)}),i("span",{className:"ds-tag",children:e?e.platform.supported?t?"Ready":"Not set up":"Unavailable":"Loading\u2026"})]})]})}function Xi({accelerator:e,availableAccelerators:t,disabled:n,onSelect:o}){return u("div",{style:{...Fe,alignItems:"center"},children:[u("div",{style:{flex:1,minWidth:0},children:[i("strong",{children:"Hardware acceleration"}),i("div",{style:oe,children:zi(t)})]}),i("div",{style:{display:"inline-flex",gap:6},children:t.map(r=>{let s=e===r;return i("button",{type:"button",className:s?"ds-btn ds-btn-primary":"ds-btn","aria-pressed":s,disabled:s||n,onClick:()=>o(r),children:Gt(r)},r)})})]})}function Ji({state:e,pending:t,onRun:n}){return u("div",{children:[u("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"baseline"},children:[i("span",{className:"ds-field-label",children:"Models \xB7 multilingual"}),i("span",{style:oe,children:"Stored in this computer's app data"})]}),u("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:12},children:[i("thead",{children:i("tr",{children:["Model","Size","Status",""].map(o=>i("th",{style:{textAlign:"left",...oe,fontWeight:600,padding:"4px 6px"},children:o},o))})}),i("tbody",{children:e.models.map(o=>i(Ki,{model:o,state:e,pending:t,onRun:n},o.id))})]})]})}function Qi({sttProvider:e,llmProvider:t,onApplyPreset:n}){let o=qi(e,t);return u("div",{style:Fe,children:[i(Wt,{tone:o.offline?"ok":"warn"}),u("div",{style:{flex:1},children:[i("strong",{children:o.offline?"Fully offline":"Not fully offline"}),i("div",{style:oe,children:o.text})]}),!o.offline&&i("button",{type:"button",className:"ds-btn",onClick:()=>n({sttProvider:"local-whisper",llmProvider:"none"}),children:"Use offline preset"})]})}function es({state:e,pending:t,onRun:n}){let o=Yi(e);return u("div",{style:Fe,"aria-live":"polite",children:[i(Wt,{tone:o.tone}),u("div",{style:{flex:1,minWidth:0},children:[i("strong",{children:o.title}),i("div",{style:oe,children:o.detail}),e.runtime.status==="installing"&&i("div",{style:{marginTop:6},children:i(mo,{value:e.runtime.progress??0,label:"Installing runtime"})})]}),u("div",{style:{display:"inline-flex",gap:6},children:[e.runtime.status==="installed"&&e.runtime.updateAvailable&&i("button",{type:"button",className:"ds-btn",disabled:t!==null,onClick:()=>n("runtime",q.installRuntime),children:"Update runtime"}),o.action&&i("button",{type:"button",className:o.action.primary?"ds-btn ds-btn-primary":"ds-btn",disabled:t==="runtime",onClick:()=>n("runtime",o.action.method),children:o.action.label})]})]})}function ts({statusMessage:e}){return u("div",{className:"ds-vis-header",children:[u("div",{children:[i("h3",{id:"ds-visibility-heading",className:"ds-vis-title",children:"Where Draft Studio Appears"}),i("p",{className:"ds-vis-subtitle",children:"Control whether Draft Studio appears inside Projects and in chat composers."})]}),i("div",{className:"ds-vis-status-slot",children:e?i("span",{role:"status",className:"ds-vis-status",children:e}):null})]})}function go({labelId:e,title:t,helpText:n,checked:o,disabled:r,onToggle:s}){return u("div",{className:"ds-toggle-card",children:[u("div",{className:"ds-toggle-copy",children:[i("span",{id:e,className:"ds-toggle-title",children:t}),i("small",{className:"ds-vis-help",children:n})]}),i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":o,"aria-labelledby":e,disabled:r,onClick:s})]})}function ft(e){X();let t=Ae(),[n,o]=g(!1),[r,s]=g(null),[d,a]=g(null),l=async c=>{o(!0),a(null),s("Saving\u2026");try{await Qe(Ee,c),s("Saved")}catch(p){s(null),a(p instanceof Error?p.message:"Could not update visibility settings.")}finally{o(!1)}};return u("section",{className:"ds-vis-section","aria-labelledby":"ds-visibility-heading",children:[i(ts,{statusMessage:r}),d?i("div",{role:"alert",className:"ds-vis-error",children:d}):null,u("div",{className:"ds-vis-controls",children:[i(go,{labelId:"ds-vis-projects-label",title:"Draft Studio tab in projects",helpText:"Display a dedicated Draft Studio tab inside each project with project-scoped drafts.",checked:t.showInProjects,disabled:n,onToggle:()=>void l({showInProjects:!t.showInProjects})}),i(go,{labelId:"ds-vis-mic-label",title:"Composer mic button",helpText:"Show the voice dictation mic button inside chat composers.",checked:t.composerMicEnabled,disabled:n,onToggle:()=>void l({composerMicEnabled:!t.composerMicEnabled})})]}),u("p",{className:"ds-vis-note",children:["Tip: You can hide or reorder the global ",i("strong",{children:"Draft Studio"})," item in Zana\u2019s left sidebar using Zana\u2019s sidebar customize menu."]})]})}function Yt(e){if(typeof e!="string")return[];let t=new Set,n=/[,\n]/;for(let o of e.split(n)){let r=o.trim().slice(0,80);if(r&&t.add(r),t.size>=200)break}return[...t]}function bo(e,t){let n=Yt(t);if(n.length===0)return[...e];let o=new Set(e),r=[...e];for(let s of n){if(r.length>=200)break;o.has(s)||(o.add(s),r.push(s))}return r}function Kt(e){return e.join(`
`)}var vo=[100,500,2e3,0],ho=[30,90,365,0];function ns(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function yo(e,t,n){let o=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;if(!Number.isFinite(o)||o<0)return t;let r=Math.round(o);return Math.min(n,r)}function os(e){return yo(e,500,5e4)}function rs(e){return yo(e,90,3650)}function xo(e){let t=e??{};return{historyEnabled:ns(t.historyEnabled),historyMaxEntries:os(t.historyMaxEntries),historyMaxDays:rs(t.historyMaxDays)}}function wo(){if(!(typeof navigator>"u"))return navigator.mediaDevices}function is(e){return e.replace(/^default\s*[-–:]\s*/i,"").trim()}function Io(e){let t=e instanceof Error?e.name:"";return t==="NotAllowedError"||t==="SecurityError"}function So(e){let t=e.filter(a=>a.kind==="audioinput"),n=t.some(a=>!!a.label?.trim()),o=null,r=[],s=new Set,d=1;for(let a of t){let l=a.label?.trim()??"";if(a.deviceId===U){l&&(o=is(l)||l);continue}!a.deviceId||s.has(a.deviceId)||(s.add(a.deviceId),r.push({deviceId:a.deviceId,label:l||`Microphone ${d}`,isDefault:!1}),d++)}return{devices:r,defaultDeviceLabel:o,labelsAvailable:n}}async function ss(e){if(!e.getUserMedia||!e.enumerateDevices)return{ok:!1,permissionDenied:!1};try{return(await e.getUserMedia({audio:!0})).getTracks().forEach(n=>n.stop()),{ok:!0,rawDevices:await e.enumerateDevices()}}catch(t){return Io(t)?{ok:!1,permissionDenied:!0}:(console.warn("Draft Studio failed to refresh audio input devices",t),{ok:!1,permissionDenied:!1})}}async function To(e={}){let t=e.mediaDevices??wo();if(!t?.enumerateDevices)return{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:!1,supported:!1,error:null};let n;try{n=await t.enumerateDevices()}catch(s){return console.warn("Draft Studio failed to enumerate audio input devices",s),{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:Io(s),supported:!0,error:"Could not list microphones. Using System default."}}let o=So(n),r=!1;if(e.requestPermissionIfUnlabeled&&!o.labelsAvailable){let s=await ss(t);s.ok?o=So(s.rawDevices):r=s.permissionDenied}return{...o,permissionDenied:r,supported:!0,error:null}}function Eo(e,t=wo()){if(!t?.addEventListener||!t?.removeEventListener)return()=>{};let n=()=>e();return t.addEventListener("devicechange",n),()=>t.removeEventListener?.("devicechange",n)}function Ro(){let[e,t]=g([]),[n,o]=g(null),[r,s]=g(!0),[d,a]=g(!1),[l,c]=g(null),[p,m]=g(!1),f=S(!0),b=S(0),w=x(async(v=!1)=>{let y=++b.current;f.current&&m(!0);try{let I=await To({requestPermissionIfUnlabeled:v});if(!f.current||b.current!==y)return;t(I.devices),o(I.defaultDeviceLabel),s(I.labelsAvailable),a(I.permissionDenied),c(I.error)}catch(I){if(console.warn("Draft Studio audio device lookup failed",I),!f.current||b.current!==y)return;t([]),c("Could not list microphones. Using System default.")}finally{f.current&&b.current===y&&m(!1)}},[]);return E(()=>{f.current=!0,w(!1);let v=Eo(()=>{w(!1)});return()=>{f.current=!1,b.current++,v()}},[w]),{devices:e,defaultDeviceLabel:n,labelsAvailable:r,permissionDenied:d,error:l,isRefreshing:p,refresh:w}}var ps={"Voice & transcription":[{key:"sttProvider",label:"Speech-to-text provider",options:["system","google-gemini","openai","local-whisper"],help:"Only configured speech providers are shown. Add API keys in Zana\u2019s Draft Studio plugin settings or set up Local Whisper below."},{key:"inputLanguage",label:"Input language",options:ot.map(e=>e.code),help:"Spoken language for transcription, or Detect automatically."},{key:"dictionary",label:"Personal dictionary",help:"Add specific names, acronyms, or technical terms to guarantee accurate spelling."}],"Draft Studio":[{key:"tone",label:"Cleanup tone",options:[...xn],help:"Fixes grammar and clarity in the original language without extending text length."},{key:"customPrompt",label:"Custom cleanup instructions",multiline:!0}],Connections:[]},Zt={sttProvider:"system",inputLanguage:"auto",tone:"standard"},Co={...Object.fromEntries(ot.map(e=>[e.code,e.label])),standard:"Standard (Fix & clarify)",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom",system:"Zana voice",none:"Off",assistant:"Zana assistant",openai:"OpenAI",anthropic:"Anthropic",google:"Google AI","google-gemini":"Google Gemini","local-whisper":"Local Whisper (on this device)"};function ms(e,t,n){return e.error?{warn:!0,text:e.error}:e.permissionDenied?{warn:!0,text:"Microphone permission denied. Allow microphone access in system settings to see device names."}:t.micDeviceId!==U&&!n?{warn:!0,text:"Selected microphone is currently disconnected. Recording will fall back to System default until reconnected."}:!e.labelsAvailable&&e.devices.length>0?{warn:!1,text:"Device names are hidden until microphone access is granted. Click Refresh to detect names."}:t.micDeviceId===U?{warn:!1,text:"Uses your OS default input device. Saved selection applies to Draft Studio and Composer dictation."}:{warn:!1,text:`Using ${n?.label??(t.micLabel||t.micDeviceId)}. Saved until you choose another mic.`}}function fs({prefs:e,audio:t,onSelect:n}){let o=t.devices.find(l=>l.deviceId===e.micDeviceId),r=e.micDeviceId!==U&&!o,s=ms(t,e,o),d=t.defaultDeviceLabel?`System default (${t.defaultDeviceLabel})`:"System default",a=l=>{if(l===U){n(U,"");return}let c=t.devices.find(p=>p.deviceId===l);n(l,c?.label??e.micLabel)};return u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-mic-select",className:"ds-settings-row-label",children:"Input microphone"}),u("div",{className:"ds-audio-status",role:t.error?"alert":void 0,children:[i("span",{className:`ds-audio-dot ${s.warn?"warn":""}`,"aria-hidden":"true"}),i("span",{children:s.text})]})]}),i("div",{className:"ds-settings-row-control",children:u("div",{className:"ds-mic-row",children:[u("select",{id:"ds-mic-select","aria-label":"Input microphone",className:"ds-select",value:e.micDeviceId,onChange:l=>a(l.target.value),children:[i("option",{value:U,children:d}),t.devices.map(l=>i("option",{value:l.deviceId,children:l.label},l.deviceId)),r&&i("option",{value:e.micDeviceId,children:`${e.micLabel||e.micDeviceId} (Disconnected)`})]}),i("button",{type:"button",className:"ds-btn",onClick:()=>void t.refresh(!0),disabled:t.isRefreshing,"aria-label":"Refresh microphones",title:"Refresh connected audio input devices",children:t.isRefreshing?"Refreshing\u2026":"\u21BB Refresh"})]})})]})}function gs({prefs:e,onToggle:t,onVolumeChange:n}){let o=()=>{e.soundCuesEnabled&&z("start",{enabled:!0,volume:e.soundCuesVolume})};return u(F,{children:[u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-sound-cues-label",className:"ds-settings-row-label",children:"Sound cues & chimes"}),i("small",{className:"ds-settings-row-help",children:"Play a subtle chime when dictation starts, finishes, or encounters an error."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e.soundCuesEnabled,"aria-labelledby":"ds-sound-cues-label",onClick:t})})]}),u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-chime-volume",className:"ds-settings-row-label",children:"Chime volume"}),i("small",{className:"ds-settings-row-help",children:"Adjust playback volume for start, stop, and error cues."})]}),i("div",{className:`ds-settings-row-control ${e.soundCuesEnabled?"":"disabled"}`,children:u("div",{className:"ds-volume-controls",children:[i("input",{id:"ds-chime-volume",type:"range",className:"ds-volume-slider","aria-label":"Chime volume",min:0,max:100,step:5,value:e.soundCuesVolume,disabled:!e.soundCuesEnabled,onChange:r=>n(Number(r.target.value)),onPointerUp:o,onKeyUp:r=>{["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(r.key)&&o()}}),u("span",{className:"ds-volume-pct",children:[e.soundCuesVolume,"%"]}),i("button",{type:"button",className:"ds-btn",disabled:!e.soundCuesEnabled,onClick:o,children:"Test chime"})]})})]})]})}function bs({values:e,onSave:t}){let n=N(()=>ie(e),[e]),o=Ro();return u("section",{id:"ds-sec-audio",className:"ds-settings-section","aria-labelledby":"ds-audio-feedback-title",children:[u("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-audio-feedback-title",className:"ds-settings-section-title",children:"Audio & Feedback"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>t({micDeviceId:U,micLabel:"",soundCuesEnabled:String(!0),soundCuesVolume:String(75)}),children:"Reset"})]}),i(fs,{prefs:n,audio:o,onSelect:(d,a)=>t({micDeviceId:d,micLabel:a})}),i(gs,{prefs:n,onToggle:()=>{let d=!n.soundCuesEnabled;t({soundCuesEnabled:String(d)}),d&&z("start",{enabled:!0,volume:n.soundCuesVolume})},onVolumeChange:d=>t({soundCuesVolume:String(d)})})]})}function vs(e){return e===0?"Unlimited":`${e.toLocaleString()} entries`}function hs(e){return e===0?"Forever":e===365?"1 year":`${e} days`}function Ao(e,t){return e.includes(t)?[...e]:[...e,t]}function ys({enabled:e,onToggle:t}){return u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("span",{id:"ds-history-enabled-label",className:"ds-settings-row-label",children:"Save activity history"}),i("small",{className:"ds-settings-row-help",children:"Store text and metadata from dictations and Draft Studio refinements locally. Audio recordings are never saved."})]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e,"aria-labelledby":"ds-history-enabled-label",onClick:t})})]})}function xs({prefs:e,onSave:t}){let n=N(()=>Ao(vo,e.historyMaxEntries),[e.historyMaxEntries]),o=N(()=>Ao(ho,e.historyMaxDays),[e.historyMaxDays]);return u(F,{children:[u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-history-max-entries",className:"ds-settings-row-label",children:"Maximum entries"}),i("small",{className:"ds-settings-row-help",children:"Starred entries are exempt from automatic pruning."})]}),i("div",{className:"ds-settings-row-control",children:i("select",{id:"ds-history-max-entries",className:"ds-select","aria-label":"Maximum history entries",value:String(e.historyMaxEntries),onChange:r=>t({historyMaxEntries:r.target.value}),children:n.map(r=>i("option",{value:String(r),children:vs(r)},r))})})]}),u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-history-max-days",className:"ds-settings-row-label",children:"Retention period"}),i("small",{className:"ds-settings-row-help",children:"Older non-starred entries are pruned automatically."})]}),i("div",{className:"ds-settings-row-control",children:i("select",{id:"ds-history-max-days",className:"ds-select","aria-label":"History retention period",value:String(e.historyMaxDays),onChange:r=>t({historyMaxDays:r.target.value}),children:o.map(r=>i("option",{value:String(r),children:hs(r)},r))})})]})]})}function Ss({includeStarred:e,clearing:t,onIncludeStarredChange:n,onCancel:o,onConfirm:r}){return u("div",{role:"alertdialog","aria-label":"Confirm clear activity history",className:"ds-settings-confirm",children:[u("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[i("strong",{style:{fontSize:12},children:"Clear all activity history?"}),u("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[i("input",{type:"checkbox",checked:e,onChange:s=>n(s.target.checked)}),i("span",{children:"Also delete starred entries"})]})]}),u("div",{style:{display:"flex",gap:6},children:[i("button",{type:"button",className:"ds-btn",disabled:t,onClick:o,children:"Cancel"}),i("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:t,onClick:r,children:t?"Clearing\u2026":"Confirm clear"})]})]})}function ws({rpc:e}){let[t,n]=g(!1),[o,r]=g(!1),[s,d]=g(!1),[a,l]=g(null),c=async()=>{d(!0),l(null);try{let p=await e.call(We,{includeStarred:o});n(!1),r(!1),p?.ok?l(p.deletedCount===0?"No matching history entries to clear.":`Cleared ${p.deletedCount} history ${p.deletedCount===1?"entry":"entries"}.`):l("History storage is unavailable.")}catch{l("Could not clear history.")}finally{d(!1)}};return i("div",{className:`ds-settings-row ${t?"stacked":""}`,children:t?i(Ss,{includeStarred:o,clearing:s,onIncludeStarredChange:r,onCancel:()=>n(!1),onConfirm:()=>void c()}):u(F,{children:[u("div",{className:"ds-settings-row-info",children:[i("span",{className:"ds-settings-row-label",children:"Clear history"}),i("small",{className:"ds-settings-row-help",children:"Remove stored dictation and refinement history from this machine."}),a?i("div",{role:"status",style:{fontSize:11.5,color:"var(--ds-text-muted)",marginTop:4},children:a}):null]}),i("div",{className:"ds-settings-row-control end",children:i("button",{type:"button",className:"ds-btn ds-btn-danger",onClick:()=>{r(!1),n(!0)},children:"Clear history"})})]})})}function Is({rpc:e,values:t,onSave:n}){let o=N(()=>xo(t),[t]);return u("section",{id:"ds-sec-history",className:"ds-settings-section","aria-labelledby":"ds-history-privacy-title",children:[u("div",{className:"ds-settings-section-head",children:[i("h2",{id:"ds-history-privacy-title",className:"ds-settings-section-title",children:"History & Privacy"}),i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>n({historyEnabled:String(!0),historyMaxEntries:String(500),historyMaxDays:String(90)}),children:"Reset"})]}),i(ys,{enabled:o.historyEnabled,onToggle:()=>n({historyEnabled:String(!o.historyEnabled)})}),i(xs,{prefs:o,onSave:n}),i(ws,{rpc:e})]})}function Ts({terms:e,atLimit:t,onRemove:n,onClearAll:o}){return u(F,{children:[i("div",{className:"ds-dict-well",children:e.length>0?i("ul",{className:"ds-dict-pills","aria-label":"Dictionary terms",children:e.map(r=>u("li",{className:"ds-dict-pill",children:[i("span",{className:"ds-dict-pill-text",children:r}),i("button",{type:"button",className:"ds-dict-pill-remove",onClick:()=>n(r),"aria-label":`Remove ${r}`,title:`Remove ${r}`,children:"\xD7"})]},r))}):i("span",{className:"ds-dict-empty",children:"No terms added yet. Type a term above or paste a comma-separated list."})}),u("div",{className:"ds-dict-footer",children:[u("span",{className:"ds-dict-count",children:[e.length===1?"1 term active":`${e.length} terms active`,t?` (max ${200})`:""]}),i("button",{type:"button",className:"ds-btn ds-dict-clear-btn",onClick:o,disabled:e.length===0,children:"Clear all"})]})]})}function Es({label:e,help:t,value:n,resetSignal:o,onChange:r}){let[s,d]=g(""),a=N(()=>Yt(n),[n]),l=a.length>=200;E(()=>{o>0&&d("")},[o]);let c=()=>{let m=s.trim();if(!m||l)return;let f=bo(a,m);d(""),f.length!==a.length&&r(Kt(f))};return u("div",{className:"ds-settings-row stacked",children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:"ds-dictionary-input",className:"ds-settings-row-label",children:e}),t&&i("small",{className:"ds-settings-row-help",children:t})]}),u("div",{className:"ds-dict-container",children:[u("div",{className:"ds-dict-input-row",children:[i("input",{id:"ds-dictionary-input",type:"text",className:"ds-dict-input",value:s,onChange:m=>d(m.target.value),onKeyDown:m=>{m.key==="Enter"&&(m.preventDefault(),c())},onPaste:m=>{let f=m.clipboardData?.getData("text");if(!f||!/[\r\n]/.test(f))return;m.preventDefault();let b=m.currentTarget.selectionStart??s.length,w=m.currentTarget.selectionEnd??s.length;d(s.slice(0,b)+f.replace(/[\r\n]+/g,", ")+s.slice(w))},placeholder:"Type a term and press Enter (or paste comma-separated)...",disabled:l}),i("button",{type:"button",className:"ds-btn ds-btn-primary ds-dict-add-btn",onClick:c,disabled:!s.trim()||l,children:"+ Add"})]}),i(Ts,{terms:a,atLimit:l,onRemove:m=>r(Kt(a.filter(f=>f!==m))),onClearAll:()=>{d(""),r("")}})]})]})}function Rs(e,t,n){let o=e.options;if(o&&e.key==="inputLanguage"&&t&&!o.includes(t))o=[...o,t];else if(o&&e.key==="sttProvider"){let s=new Set(n);s.add("system"),o=o.filter(d=>s.has(d))}let r=!!(e.key==="sttProvider"&&t&&o&&!o.includes(t));return{optionValues:o,isUnconfiguredSelection:r}}function Cs({field:e,values:t,availableSttProviders:n,resetSignal:o,onSave:r}){if(e.key==="dictionary")return i(Es,{label:e.label,help:e.help,value:t.dictionary??"",resetSignal:o,onChange:c=>r({dictionary:c})});let s=t[e.key]??Zt[e.key]??"",{optionValues:d,isUnconfiguredSelection:a}=Rs(e,s,n),l=`ds-setting-${e.key}`;return u("div",{className:`ds-settings-row ${e.multiline?"stacked":""}`,children:[u("div",{className:"ds-settings-row-info",children:[i("label",{htmlFor:l,className:"ds-settings-row-label",children:e.label}),e.help&&i("small",{className:"ds-settings-row-help",children:e.help})]}),i("div",{className:"ds-settings-row-control",children:d?u("select",{id:l,className:"ds-select",value:a?"":s,onChange:c=>r({[e.key]:c.target.value}),children:[a&&i("option",{value:"",disabled:!0,hidden:!0,children:`${Co[s]??s} (Not configured)`}),d.map(c=>i("option",{value:c,children:Co[c]??c},c))]}):e.multiline?i("textarea",{id:l,className:"ds-custom-prompt-input",value:t[e.key]??"",onChange:c=>r({[e.key]:c.target.value})}):i("input",{id:l,type:e.secret?"password":"text",className:"ds-select",value:t[e.key]??"",onChange:c=>r({[e.key]:c.target.value}),placeholder:e.secret?"Enter API key\u2026":void 0})})]})}function As(e){let[t,n]=g(e[0]?.id??"ds-sec-voice"),o=S(null);E(()=>{let s=o.current;if(!s)return;let d=()=>{let a=s.scrollTop+40,l=e[0]?.id??"ds-sec-voice";for(let c of e){let p=document.getElementById(c.id);p&&p.offsetTop-s.offsetTop<=a&&(l=c.id)}n(l)};return s.addEventListener("scroll",d,{passive:!0}),()=>s.removeEventListener("scroll",d)},[e]);let r=x(s=>{n(s);let d=document.getElementById(s);d&&typeof d.scrollIntoView=="function"&&d.scrollIntoView({behavior:"smooth",block:"start"})},[]);return{activeSectionId:t,scrollRef:o,jumpToSection:r}}function qt({category:e,id:t,titleId:n,values:o,availableSttProviders:r,resetSignal:s,onSave:d,onResetVoice:a}){let l=ps[e]??[];return u("section",{id:t,className:"ds-settings-section","aria-labelledby":n,children:[u("div",{className:"ds-settings-section-head",children:[i("h2",{id:n,className:"ds-settings-section-title",children:e}),e!=="Connections"?i("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>{e==="Voice & transcription"&&a(),d(Object.fromEntries(l.map(c=>[c.key,Zt[c.key]??""])))},children:"Reset"}):null]}),e==="Connections"?i("p",{className:"ds-settings-note",children:"Manage API keys in Zana\u2019s Draft Studio plugin settings."}):null,l.filter(c=>!(c.key==="customPrompt"&&o.tone!=="custom")).map(c=>i(Cs,{field:c,values:o,availableSttProviders:r,resetSignal:s,onSave:d},c.key))]})}function Ps(e){let[t,n]=g({}),[o,r]=g(["system"]),[s,d]=g("Loading\u2026"),[a,l]=g(null),[c,p]=g(0),m=S(0),f=S({}),b=S(!0),w=S(e);w.current=e;let v=x(()=>{w.current.call(fe).then(h=>{b.current&&r(Ze(h))}).catch(()=>{})},[]);le(Ye,v),le(Ke,v),E(()=>{b.current=!0;let h=!0;return w.current.call(ge).then(R=>{if(!h)return;let P=R||{};f.current=P,n(P),he(P),d("Saved")}).catch(()=>{h&&d("Could not load settings")}),v(),()=>{h=!1,b.current=!1}},[v]);let y=x(h=>{let R=++m.current,P=f.current={...f.current,...h};n(P),he(P),d("Saving\u2026"),w.current.call(se,P).then(()=>{R===m.current&&(l(null),d("Saved"))}).catch(()=>{R===m.current&&(l(P),d("Could not save settings."))})},[]),I=x(()=>p(h=>h+1),[]);return{values:t,availableSttProviders:o,status:s,failedPatch:a,resetSignal:c,refreshStatus:v,save:y,triggerVoiceReset:I}}function Do({rpc:e,onBack:t,pluginId:n}){X();let o=Ps(e),r=N(()=>[{id:"ds-sec-voice",label:"Voice & transcription"},{id:"ds-sec-whisper",label:"Local Whisper"},{id:"ds-sec-audio",label:"Audio & Feedback"},{id:"ds-sec-studio",label:"Draft Studio"},{id:"ds-sec-history",label:"History & Privacy"},{id:"ds-sec-connections",label:"Connections"},...n?[{id:"ds-sec-visibility",label:"Visibility"}]:[]],[n]),{activeSectionId:s,scrollRef:d,jumpToSection:a}=As(r);return u("div",{className:"ds-settings-shell",children:[u("div",{className:"ds-settings-topbar",children:[u("div",{className:"ds-settings-heading-group",children:[i("h1",{className:"ds-settings-title",children:"Settings"}),i("span",{className:"ds-settings-subtitle",children:"Configure voice and cleanup defaults"})]}),u("div",{className:"ds-settings-topbar-right",children:[u("div",{className:"ds-settings-status",children:[i("span",{role:"status",children:o.status}),o.failedPatch?i("button",{type:"button",className:"ds-btn",onClick:()=>o.save(o.failedPatch),children:"Retry"}):null]}),i("button",{type:"button",className:"ds-btn",onClick:t,children:"Back to Studio"})]})]}),u("div",{className:"ds-settings-body",children:[i("nav",{className:"ds-settings-nav","aria-label":"Settings sections",children:r.map(l=>i("button",{type:"button",className:"ds-settings-nav-item","aria-current":s===l.id?"true":void 0,onClick:()=>a(l.id),children:l.label},l.id))}),i("main",{className:"ds-settings-scroll",ref:d,children:u("div",{className:"ds-settings-content",children:[i(qt,{category:"Voice & transcription",id:"ds-sec-voice",titleId:"ds-voice-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),i("div",{id:"ds-sec-whisper",className:"ds-settings-section",children:i(fo,{rpc:e,sttProvider:o.values.sttProvider??Zt.sttProvider,llmProvider:o.values.llmProvider,onApplyPreset:o.save,onReadyChange:o.refreshStatus})}),i(bs,{values:o.values,onSave:o.save}),i(qt,{category:"Draft Studio",id:"ds-sec-studio",titleId:"ds-studio-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),i(Is,{rpc:e,values:o.values,onSave:o.save}),i(qt,{category:"Connections",id:"ds-sec-connections",titleId:"ds-connections-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),n?i("div",{id:"ds-sec-visibility",className:"ds-settings-section",children:i(ft,{pluginId:n})}):null]})})]})]})}function Ds(e){try{return eo(localStorage.getItem(e))}catch{return ut}}function Ms(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function ks(){let[e,t]=g(null),n=S(null),[o,r]=g(null),s=S(null),d=x(l=>{n.current=l,t(l)},[]),a=x(l=>{s.current=l,r(l)},[]);return{draftHistoryId:e,draftHistoryIdRef:n,updateDraftHistoryId:d,resultHistoryId:o,resultHistoryIdRef:s,updateResultHistoryId:a}}function Ns({storageKey:e,activityBusy:t,snapshot:n,draftHistoryIdRef:o,resultHistoryIdRef:r,updateDraftHistoryId:s,updateResultHistoryId:d,applyParsedDraft:a}){let[l,c]=g(null);E(()=>{a(Ds(e)),c(e)},[e,a]),E(()=>{l!==e||t||(!n.inputText.trim()&&o.current!==null&&s(null),!n.outputText.trim()&&r.current!==null&&d(null))},[l,e,n.inputText,n.outputText,t,o,r,s,d]),E(()=>{l===e&&Ms(e,n)},[l,e,n])}function Mo(e,t){let n=Ot(e),o=S(!1),[r,s]=g(!1),[d,a]=g(""),[l,c]=g(""),p=ks(),[m,f]=g("assistant"),[b,w]=g("assistant"),[v,y]=g("system"),[I,h]=g(""),[R,P]=g(T.improve),[C,A]=g("standard"),[L,$]=g("general"),[Y,k]=g(ye),[B,G]=g(""),J=x(()=>{o.current=!0,s(!0)},[]),_=x(D=>{a(D.inputText),c(D.outputText),p.updateDraftHistoryId(D.historyEntryId),p.updateResultHistoryId(D.resultHistoryEntryId),f(D.selectedProviderId),w(D.selectedModelId),o.current=D.userManuallySelected,s(D.userManuallySelected),y(D.sttProvider),h(D.sttModel),P(D.selectedPresetId),A(D.selectedToneId),$(D.selectedPromptStyle),k(D.targetLanguage),G(D.customPrompt)},[p.updateDraftHistoryId,p.updateResultHistoryId]),W={inputText:d,outputText:l,historyEntryId:p.draftHistoryId,resultHistoryEntryId:p.resultHistoryId,selectedProviderId:m,selectedModelId:b,userManuallySelected:r||o.current,sttProvider:v,sttModel:I,selectedPresetId:R,selectedToneId:C,selectedPromptStyle:L,targetLanguage:Y,customPrompt:B};return Ns({storageKey:n,activityBusy:t,snapshot:W,draftHistoryIdRef:p.draftHistoryIdRef,resultHistoryIdRef:p.resultHistoryIdRef,updateDraftHistoryId:p.updateDraftHistoryId,updateResultHistoryId:p.updateResultHistoryId,applyParsedDraft:_}),{inputText:d,setInputText:a,outputText:l,setOutputText:c,draftHistoryIdRef:p.draftHistoryIdRef,updateDraftHistoryId:p.updateDraftHistoryId,resultHistoryIdRef:p.resultHistoryIdRef,updateResultHistoryId:p.updateResultHistoryId,selectedProviderId:m,setSelectedProviderId:f,selectedModelId:b,setSelectedModelId:w,userManuallySelectedModel:o,markUserManuallySelected:J,sttProvider:v,setSttProvider:y,sttModel:I,setSttModel:h,selectedPresetId:R,setSelectedPresetId:P,selectedToneId:C,setSelectedToneId:A,selectedPromptStyle:L,setSelectedPromptStyle:$,targetLanguage:Y,setTargetLanguage:k,customPrompt:B,setCustomPrompt:G}}var V={FREE_OR_LOCAL:0,NANO:10,FLASH_LITE:12,MINI:20,SPARK:22,FLASH:25,LIGHTWEIGHT:28,OPEN_WEIGHT:32,HAIKU:35,REASONING_MINI:42,NEUTRAL_DEFAULT:50,STANDARD_GPT:60,CODEX:62,PRO:65,SONNET:70,REASONING_FULL:75,FLAGSHIP_PRO:85,OPUS:95},Ls=[{pattern:/(?:^|[:\s-])free(?=$|[\s)\]])|\bollama\b|\b:local\b/,rank:V.FREE_OR_LOCAL},{pattern:/\bnano\b/,rank:V.NANO},{pattern:/\bflash[- ]?lite\b/,rank:V.FLASH_LITE},{pattern:/\bo[134][- ]mini\b/,rank:V.REASONING_MINI},{pattern:/\bmini\b/,rank:V.MINI},{pattern:/\bspark\b/,rank:V.SPARK},{pattern:/\bflash\b/,rank:V.FLASH},{pattern:/\b(?:lite|light|micro|tiny|small|instant)\b/,rank:V.LIGHTWEIGHT},{pattern:/\bhaiku\b/,rank:V.HAIKU},{pattern:/\bopus\b/,rank:V.OPUS},{pattern:/\b(?:codex[- ]max|ultra|heavy|max)\b/,rank:V.FLAGSHIP_PRO},{pattern:/\b(?:gpt|o[134])[a-z0-9.-]*[- ]pro\b/,rank:V.FLAGSHIP_PRO},{pattern:/\bsonnet\b/,rank:V.SONNET},{pattern:/\b(?:o1|o3|o4)\b/,rank:V.REASONING_FULL},{pattern:/\bpro\b/,rank:V.PRO},{pattern:/\bcodex\b/,rank:V.CODEX},{pattern:/\bgpt[- ]?\d/,rank:V.STANDARD_GPT},{pattern:/\bdeepseek[- ]?(?:r1|reasoner)\b/,rank:V.REASONING_MINI},{pattern:/\b(?:deepseek|llama|qwen|gemma|mistral)\b/,rank:V.OPEN_WEIGHT}];function ko(e){let n=`${e.id} ${e.label??""}`.toLowerCase().replace(/[_/]+/g," ");for(let o of Ls)if(o.pattern.test(n))return o.rank;return V.NEUTRAL_DEFAULT}function _s(e,t){let n=ko(e)-ko(t);return n!==0?n:(e.label||e.id).localeCompare(t.label||t.id,void 0,{sensitivity:"base",numeric:!0})}function Xt(e){return[...e].sort(_s)}var Os={"assistant:assistant":"assistant"};function Hs(e,t){return[...e].sort((n,o)=>t(n).localeCompare(t(o),void 0,{sensitivity:"base",numeric:!0}))}function No(e,t){let n=e.toLowerCase();return!!(t.providerId&&n===t.providerId.toLowerCase()||t.familyId&&n.includes(t.familyId.toLowerCase()))}function js(e){return Jn.map(t=>{let n=No(t.id,e);return{...t,isComposerMatch:n,models:Xt(t.models).map(o=>({...o,isComposerMatch:n}))}})}function Fs(e,t){let n=No(e.providerId,t),o=Xt(e.models).map(r=>({id:r.id,key:Os[`${e.providerId}:${r.id}`]??r.id,label:r.label||r.id,providerId:e.providerId,isComposerMatch:n}));return{id:e.providerId,displayName:e.displayName||e.providerId,isComposerMatch:n,error:e.error??null,models:o}}function Lo(e,t){let n=(e??[]).filter(r=>Array.isArray(r.models)&&r.models.length>0),o=n.length===0?js(t):n.map(r=>Fs(r,t));return Hs(o,r=>r.displayName||r.id)}function Us(e,t){let n=e.find(o=>o.isComposerMatch&&o.models.length>0)??e.find(o=>o.isComposerMatch);if(n){let o=n.models[0];return{providerId:n.id,modelId:o?o.key||o.id:void 0}}if(t&&t.providerId!=="assistant"){let o=e.find(r=>r.id===t.providerId&&r.models.length>0);if(o){let s=(t.modelId?o.models.find(d=>d.id===t.modelId||d.key===t.modelId):void 0)??o.models[0];return{providerId:o.id,modelId:s?s.key||s.id:void 0}}}return null}function Vs(e,t,n){let o=e.indexOf(pt),r=o>=0?e.slice(0,o):null,s=o>=0?e.slice(o+pt.length):e,d=r?t.filter(a=>a.id===r):t;for(let a of d){let l=a.models.find(c=>c.key===s||c.id===s);if(l)return{providerId:a.id,selectedModelKey:l.key||l.id,actualModelId:l.id}}return{providerId:n,selectedModelKey:"",actualModelId:s}}function Bs(e){return e.some(t=>t.providerId!=="assistant"&&Array.isArray(t.models)&&t.models.length>0)}function _o(e,t,n,o){!t.current||n>=Ut.length||(e.current=setTimeout(()=>{t.current&&o()},Ut[n]))}function zs(e,t,n){let[o,r]=g(null),[s,d]=g(!0),[a,l]=g(null),c=S(0),p=S(null),m=x(()=>{p.current&&clearTimeout(p.current),p.current=null},[]),f=x((b={})=>{let w=b.refresh===!0,v=b.retryAttempt??0;m();let y=++c.current;d(!0),(w||v===0)&&l(null);let I=()=>f({retryAttempt:v+1});e.current.call(fn,w?{refresh:!0}:void 0).then(h=>{if(!t.current||c.current!==y)return;let R=Array.isArray(h)?h:[];r(R),d(!1),!Bs(R)&&!w&&_o(p,t,v,I)}).catch(()=>{!t.current||c.current!==y||(d(!1),l("Could not load Composer models. Using Zana Assistant."),_o(p,t,v,I))})},[m,t,e]);return le(Ke,b=>{!t.current||!Array.isArray(b)||(c.current++,r(b),d(!1),l(null),m(),n())}),E(()=>()=>{c.current++,m()},[m]),{discoveredProviders:o,isLoadingModels:s,modelsLoadError:a,loadAvailableModels:f}}function $s({rpcRef:e,providerOptions:t,activeProvider:n,activeModel:o,selectedProviderId:r,setSelectedProviderId:s,setSelectedModelId:d,userManuallySelectedModel:a,onManualModelSelect:l,onErrorNotice:c}){let[p,m]=g(!0),f=S(!0),b=S(0),w=x(I=>{f.current=I,m(I)},[]),v=x(I=>{let h=++b.current,R=f.current;w(I);let P=I?n?.id??"assistant":"none",C=I?o?.id??"assistant":"";e.current.call(se,{llmProvider:P,llmModel:C}).catch(()=>{b.current===h&&w(R),c("Could not update cleanup setting.")})},[o?.id,n?.id,c,e,w]),y=x(I=>{let h=Vs(I,t,r);h.selectedModelKey&&(a.current=!0,l?.(),s(h.providerId),d(h.selectedModelKey),f.current&&e.current.call(se,{llmProvider:h.providerId,llmModel:h.actualModelId}).catch(()=>{c("Could not update refinement model setting.")}))},[c,l,t,e,r,d,s,a]);return{autoCleanupEnabled:p,setAutoCleanupEnabled:w,handleToggleAutoCleanup:v,handleGroupedModelChange:y}}function Oo(e){let{rpc:t,mountedRef:n,composerProviderId:o,composerFamilyId:r,selectedProviderId:s,setSelectedProviderId:d,selectedModelId:a,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:p,savedLlmSettings:m,onModelsRealtimeRefresh:f,onErrorNotice:b}=e,w=S(t);w.current=t;let v=zs(w,n,f),y=N(()=>Lo(v.discoveredProviders,{providerId:o,familyId:r}),[v.discoveredProviders,o,r]),I=N(()=>y.find(C=>C.id===s)??y[0],[y,s]),h=I?.models??[],R=N(()=>h.find(C=>C.id===a||C.key===a)??h[0],[h,a]);E(()=>{if(v.discoveredProviders===null||c.current||y.length===0)return;let C=Us(y,m);C&&(d(C.providerId),C.modelId&&l(C.modelId))},[v.discoveredProviders,y,m,l,d,c]);let P=$s({rpcRef:w,providerOptions:y,activeProvider:I,activeModel:R,selectedProviderId:s,setSelectedProviderId:d,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:p,onErrorNotice:b});return{isLoadingModels:v.isLoadingModels,modelsLoadError:v.modelsLoadError,loadAvailableModels:v.loadAvailableModels,providerOptions:y,activeProvider:I,activeModel:R,...P}}function Ho(){let[e,t]=g(null),[n,o]=g(null),r=S(null),s=S(null),d=x(()=>{r.current&&(clearTimeout(r.current),r.current=null),s.current&&(clearTimeout(s.current),s.current=null)},[]);E(()=>d,[d]);let a=x((c,p=2500)=>{r.current&&clearTimeout(r.current),t(c),r.current=setTimeout(()=>{t(m=>m===c?null:m)},p)},[]),l=x((c,p=2500)=>{s.current&&clearTimeout(s.current),o(c),s.current=setTimeout(()=>{o(m=>m===c?null:m)},p)},[]);return{statusNotice:e,insertNotice:n,setStatusNotice:t,flashStatusNotice:a,flashInsertNotice:l}}function Gs(e,t,n){return e===T.translate||e===T.prompt?"standard":e===T.custom?"custom":e===T.improve?t:n||"technical"}function Ws(e){return e.presetId&&Ie.has(e.presetId)?e.presetId:e.targetLanguage?T.translate:e.promptStyle?T.prompt:e.tone==="custom"?T.custom:T.improve}function Ys({inputText:e,outputText:t,setInputText:n,flashStatusNotice:o,onPasteUnavailable:r}){let[s,d]=g(!1),[a,l]=g(!1),c=S(null),p=S(null);E(()=>()=>{c.current&&clearTimeout(c.current),p.current&&clearTimeout(p.current)},[]);let m=x(async()=>{let w=await _n();if(w.status==="ok"){n(v=>be(v,w.text)),o("Pasted from clipboard into input draft!");return}if(w.status==="empty"){o("Clipboard is empty.");return}r?.(),o(`Clipboard access blocked \u2014 press ${Ln()} to paste.`,4e3)},[o,r,n]),f=x(async()=>{e&&(await ce(e)?(l(!0),c.current&&clearTimeout(c.current),c.current=setTimeout(()=>l(!1),2e3),o("Input draft copied to clipboard!")):o("Failed to copy to clipboard.",3e3))},[o,e]),b=x(async()=>{t&&(await ce(t)?(d(!0),p.current&&clearTimeout(p.current),p.current=setTimeout(()=>d(!1),2e3),o("Refined output copied to clipboard!")):o("Failed to copy to clipboard.",3e3))},[o,t]);return{isCopiedInput:a,isCopiedOutput:s,handlePasteInput:m,handleCopyInput:f,handleCopyOutput:b}}function Ks({rpc:e,mountedRef:t,projectId:n,activeThreadId:o,inputText:r,setOutputText:s,draftHistoryIdRef:d,updateDraftHistoryId:a,updateResultHistoryId:l,selectedPresetId:c,selectedToneId:p,selectedPromptStyle:m,targetLanguage:f,customPrompt:b,activeProvider:w,activeModelId:v,flashStatusNotice:y}){let[I,h]=g(!1),[R,P]=g(null),C=S(0),A=x(()=>{C.current++,t.current&&h(!1)},[t]);E(()=>()=>{C.current++,t.current&&h(!1)},[t,n]);let L=x(async()=>{let Y=r.trim();if(!Y||I||!v||c===T.custom&&!b.trim())return;let k=He.find(H=>H.id===c),B=c===T.custom,G=c===T.translate,J=c===T.prompt,_=Gs(c,p,k?.tone),W=w?.id??"assistant",D=++C.current;h(!0);try{let H=await e.call(mn,{text:Y,tone:_,...G?{targetLanguage:f}:{},...J?{promptStyle:m}:{},...B?{customPrompt:b.trim()}:{},...!B&&!G&&!J&&k?.instruction?{instruction:k.instruction}:{},llmProvider:W,llmModel:v,source:"studio",presetId:c,...n?{projectId:n}:{},...o?{threadId:o}:{},...d.current?{historyEntryId:d.current}:{}});if(!t.current||C.current!==D)return;H.ok?(H.historyEntryId&&(a(H.historyEntryId),l(H.historyEntryId)),s(H.text),P(`${w?.displayName||W}: ${H.llmModel||v}`)):y(H.message,4e3)}catch(H){if(!t.current||C.current!==D)return;y(H instanceof Error?H.message:"Refinement request failed.",4e3)}finally{t.current&&C.current===D&&h(!1)}},[v,w,o,b,d,y,r,I,t,n,e,c,m,p,s,f,a,l]),$=S(L);return $.current=L,{isRefining:I,lastUsedModel:R,handleRefine:L,handleRefineRef:$,invalidateRefinement:A}}function qs(e,t,n,o){return x(r=>{if(r){if(e&&typeof e.updateText=="function")try{e.updateText(s=>be(s,r)),e.focus?.(),n("Inserted into Composer!"),o("Inserted into Composer!");return}catch{}if(t&&typeof t.toCompose=="function"){t.toCompose({initialPrompt:r,focusPrompt:!0}),n("Opened in New Thread Composer!"),o("Opened in New Thread Composer!");return}ce(r).then(s=>{o(s?"No active composer \u2014 copied prompt to clipboard.":"Composer focus unavailable.",3e3)})}},[e,n,o,t])}function jo(e){let[t,n]=g(!1),o=N(()=>e.outputText&&t?lt(e.inputText,e.outputText):[],[e.inputText,e.outputText,t]),r=Ks(e),s=Ys(e),d=qs(e.composer,e.navigate,e.flashInsertNotice,e.flashStatusNotice),a=x(()=>{e.inputText&&(r.invalidateRefinement(),e.setInputText(""),e.updateDraftHistoryId(null),e.flashStatusNotice("Draft cleared."))},[e.flashStatusNotice,e.inputText,e.setInputText,e.updateDraftHistoryId,r.invalidateRefinement]),l=x(()=>{e.outputText&&(r.invalidateRefinement(),e.setOutputText(""),n(!1),e.updateResultHistoryId(null),e.flashStatusNotice("Result cleared."))},[e.flashStatusNotice,e.outputText,e.setOutputText,e.updateResultHistoryId,r.invalidateRefinement]),c=x(()=>{e.outputText&&(r.invalidateRefinement(),e.setInputText(e.outputText),e.updateDraftHistoryId(e.resultHistoryIdRef.current),e.setOutputText(""),e.updateResultHistoryId(null),n(!1),e.flashStatusNotice("Refined output moved to input draft."))},[e.flashStatusNotice,e.outputText,e.resultHistoryIdRef,e.setInputText,e.setOutputText,e.updateDraftHistoryId,e.updateResultHistoryId,r.invalidateRefinement]),p=x(m=>{if(r.invalidateRefinement(),e.updateDraftHistoryId(null),e.updateResultHistoryId(null),e.setInputText(m.rawText),e.setOutputText(m.kind==="refinement"||m.outputText!==m.rawText?m.outputText:""),m.kind==="refinement"||m.presetId||m.targetLanguage||m.promptStyle||m.customPrompt){let f=Ws(m);e.setSelectedPresetId(f),m.tone&&ee.some(b=>b.id===m.tone)&&e.setSelectedToneId(m.tone),m.targetLanguage&&e.setTargetLanguage(ue(m.targetLanguage)?.code??ye),m.promptStyle&&te.some(b=>b.id===m.promptStyle)?e.setSelectedPromptStyle(m.promptStyle):f===T.prompt&&e.setSelectedPromptStyle(qe),e.setCustomPrompt(m.customPrompt??"")}n(!1),e.setPendingLoadEntry(null),e.setSettingsOpen(!1),e.setActiveTab("studio"),e.flashStatusNotice("Loaded entry into Studio.")},[e.flashStatusNotice,e.setActiveTab,e.setCustomPrompt,e.setInputText,e.setOutputText,e.setPendingLoadEntry,e.setSelectedPresetId,e.setSelectedPromptStyle,e.setSelectedToneId,e.setSettingsOpen,e.setTargetLanguage,e.updateDraftHistoryId,e.updateResultHistoryId,r.invalidateRefinement]);return{isRefining:r.isRefining,lastUsedModel:r.lastUsedModel,showDiff:t,setShowDiff:n,isCopiedInput:s.isCopiedInput,isCopiedOutput:s.isCopiedOutput,diffTokens:o,handleRefine:r.handleRefine,handleRefineRef:r.handleRefineRef,handlePasteInput:s.handlePasteInput,handleCopyInput:s.handleCopyInput,handleCopyOutput:s.handleCopyOutput,handleClearDraft:a,handleClearResult:l,handleReplaceInput:c,insertTextIntoComposer:d,applyHistoryEntryToStudio:p}}function Zs(e,t,n){let o=e||{};typeof o.sttProvider=="string"&&o.sttProvider&&t.setSttProvider(o.sttProvider),typeof o.sttModel=="string"&&t.setSttModel(o.sttModel),typeof o.llmProvider=="string"&&o.llmProvider&&o.llmProvider!=="none"?n({providerId:o.llmProvider,modelId:typeof o.llmModel=="string"&&o.llmModel?o.llmModel:void 0}):o.llmProvider==="none"&&n(null),e&&typeof e=="object"&&t.updateAudioPrefsIfChanged(he(o))}function Fo(e){let[t,n]=g(null),o=S(!0),r=S(0),s=S(0),d=S(e.rpc);d.current=e.rpc;let a=S(e);a.current=e;let l=x(m=>{m&&(m.llmProvider&&a.current.setAutoCleanupEnabled(m.llmProvider!=="none"),m.sttProvider&&a.current.setSttProvider(m.sttProvider),typeof m.sttKeyConfigured=="boolean"&&a.current.setSttKeyConfigured(m.sttKeyConfigured),a.current.setAvailableSttProviders(Ze(m)))},[]),c=x(()=>{let m=++r.current;d.current.call(fe).then(f=>{o.current&&r.current===m&&l(f)}).catch(f=>{!o.current||r.current!==m||(console.warn(`[DraftStudio] ${fe} failed:`,f),a.current.onErrorNotice?.("Could not refresh Draft Studio status."))})},[l]),p=x(()=>{let m=++s.current;d.current.call(ge).then(f=>{!o.current||s.current!==m||Zs(f,a.current,n)}).catch(f=>{!o.current||s.current!==m||(console.warn(`[DraftStudio] ${ge} failed:`,f),a.current.onErrorNotice?.("Could not load Draft Studio settings."))})},[]);return E(()=>(o.current=!0,c(),p(),()=>{o.current=!1,r.current++,s.current++}),[p,c]),{mountedRef:o,savedLlmSettings:t,refreshStatus:c,loadStudioSettings:p}}async function Xs(e,t,n,o){let r=await e.stop();if(!o.isCurrentOp())return;z("stop",n);let s=await nt(o.rpcRef.current,r);if(!o.isCurrentOp())return;let d=await o.rpcRef.current.call(Ge,{audio:s.base64,mimeType:s.mimeType,transcriptionOnly:!0,source:"studio",...o.projectId?{projectId:o.projectId}:{},...o.activeThreadId?{threadId:o.activeThreadId}:{},...typeof t=="number"?{audioDurationMs:t}:{},...o.draftHistoryIdRef.current?{historyEntryId:o.draftHistoryIdRef.current}:{}});o.isCurrentOp()&&(d.ok&&d.status==="ok"?(z("complete",n),d.historyEntryId&&o.updateDraftHistoryId(d.historyEntryId),o.setInputText(a=>be(a,d.text)),o.setDictationError(null)):d.ok&&d.status==="no-speech"?o.flashStatusNotice("No speech detected. Try speaking closer to the microphone.",4e3):d.ok||(z("error",n),o.flashStatusNotice(d.message,4e3),o.setDictationError(d.message),d.code==="MISSING_KEY"&&(o.setSttKeyConfigured(!1),o.refreshStatus())))}function Js(e,t,n){let o=S(null),r=S(null),s=x(()=>{o.current&&(clearInterval(o.current),o.current=null),r.current&&(clearInterval(r.current),r.current=null)},[]),d=x(()=>{s(),o.current=setInterval(()=>t(a=>a+1),1e3),r.current=setInterval(()=>{e.current&&n(e.current.getAudioLevel?.()??null)},100)},[e,s,n,t]);return{clearStudioTimers:s,startStudioTimers:d}}function Qs({rpcRef:e,setSttProvider:t,setSttModel:n,setDictationError:o,refreshStatus:r,flashStatusNotice:s}){let d=x(l=>{t(l),o(null),e.current.call(se,{sttProvider:l}).then(()=>r()).catch(()=>s("Could not update speech provider setting."))},[s,r,e,o,t]),a=x(l=>{n(l),e.current.call(se,{sttModel:l}).catch(()=>s("Could not update speech model setting."))},[s,e,n]);return{handleSttProviderChange:d,handleSttModelChange:a}}function Uo({rpc:e,mountedRef:t,projectId:n,activeThreadId:o,sttProvider:r,setSttProvider:s,setSttModel:d,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:c,refreshStatus:p,flashStatusNotice:m,startSession:f=me}){let[b,w]=g(!0),[v,y]=g(["system"]),[I,h]=g(null),[R,P]=g(!1),[C,A]=g(!1),[L,$]=g(!1),[Y,k]=g(0),[B,G]=g(null),[J,_]=g(()=>ve()),W=S(J);W.current=J;let D=S(null),H=S(null),re=S(!1),xe=S(0),Ue=S(n);Ue.current=n;let gt=S(e);gt.current=e;let{clearStudioTimers:Se,startStudioTimers:Qt}=Js(D,k,G),en=Qs({rpcRef:gt,setSttProvider:s,setSttModel:d,setDictationError:h,refreshStatus:p,flashStatusNotice:m}),Bo=x(O=>{_(j=>j.micDeviceId===O.micDeviceId&&j.micLabel===O.micLabel&&j.soundCuesEnabled===O.soundCuesEnabled&&j.soundCuesVolume===O.soundCuesVolume?j:O)},[]);E(()=>()=>{xe.current++,re.current=!1,H.current=null,Se(),D.current&&(D.current.cancel(),D.current=null),t.current&&(P(!1),A(!1),$(!1),G(null))},[Se,t,n]);let Ve=x((O,j)=>()=>t.current&&xe.current===O&&Ue.current===j,[t]),Be=x(async O=>{let j=Ue.current,bt=++xe.current,De=Ve(bt,j);A(!1),G(null),Se();let Q=D.current;D.current=null;let Z=H.current;H.current=null;let we=Z!==null?Math.max(0,Date.now()-Z):void 0;if(Q){$(!0);try{await Xs(Q,we,O,{rpcRef:gt,isCurrentOp:De,projectId:j,activeThreadId:o,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:c,setDictationError:h,setSttKeyConfigured:w,refreshStatus:p,flashStatusNotice:m})}catch(Me){if(!De())return;z("error",O),m(Me instanceof Error?Me.message:"Transcription failed.")}finally{De()&&$(!1)}}},[o,Se,a,m,Ve,p,c,l]),tn=x(async(O,j)=>{if(h(null),ne(r)&&!b){z("error",j);let Z=r==="openai"?"OpenAI":"Google Gemini";h(`API key required for direct ${Z} speech-to-text. Switch to System (Zana Voice) below to dictate using host voice.`),m(`API key required for ${Z}. Switch to System (Zana Voice) to dictate thoughts.`);return}let bt=Ue.current,De=++xe.current,Q=Ve(De,bt);re.current=!0,P(!0);try{let Z=z("start",j);if(Z&&(await Z,!Q()))return;let we=await(O.micDeviceId!==U?f({deviceId:O.micDeviceId}):f());if(!Q()){we.cancel();return}we.onError=Me=>{Q()&&(D.current=null,H.current=null,A(!1),G(null),Se(),z("error",j),h(Me.message),m(Me.message))},we.onAutoStop=()=>{Q()&&(m("Recording limit reached. Transcribing captured audio."),Be(j))},D.current=we,H.current=Date.now(),A(!0),k(0),Qt()}catch(Z){if(!Q())return;z("error",j),m(Z instanceof Error?Z.message:"Microphone access denied.")}finally{Q()&&(re.current=!1,P(!1))}},[Se,m,Ve,f,Qt,Be,b,r]),zo=x(async()=>{if(re.current||L)return;let O=W.current,j={enabled:O.soundCuesEnabled,volume:O.soundCuesVolume};C?await Be(j):await tn(O,j)},[C,L,tn,Be]),nn=N(()=>{let O=new Set(v);return O.add("system"),Ft.filter(j=>O.has(j.id))},[v]);return{sttKeyConfigured:b,setSttKeyConfigured:w,availableSttProviders:v,setAvailableSttProviders:y,visibleSttOptions:nn,isCurrentSttAvailable:nn.some(O=>O.id===r),dictationError:I,setDictationError:h,isStarting:R,isRecording:C,isTranscribing:L,recordingSeconds:Y,audioLevel:B,updateAudioPrefsIfChanged:Bo,handleToggleDictation:zo,handleSttProviderChange:en.handleSttProviderChange,handleSttModelChange:en.handleSttModelChange}}function Vo({focusWindow:e,bringBack:t}){return X(),u("div",{className:"ds-container","data-testid":"ds-detached-placeholder",children:[i("style",{children:Oe}),i("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[i("div",{className:"ds-empty-icon",children:i(mt,{})}),i("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is open in its own window"}),i("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Focus the floating window or bring Draft Studio back to this project tab."}),u("div",{style:{display:"flex",gap:8,marginTop:4},children:[i("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:e,children:"Focus Window"}),i("button",{type:"button",className:"ds-btn",onClick:t,children:"Bring Back"})]})]})})]})}function ea(e){let t=an();return t||(e&&e.replace(/^\/+/,"").toLowerCase()===Te?"history":"studio")}function ta(e){let[t,n]=g(()=>ea(e)),[o,r]=g(!1),[s,d]=g(null);return E(()=>{e&&e.replace(/^\/+/,"").toLowerCase()===Te&&(r(!1),n("history"))},[e]),E(()=>dn(a=>{r(!1),n(a)}),[]),{activeTab:t,setActiveTab:n,settingsOpen:o,setSettingsOpen:r,pendingLoadEntry:s,setPendingLoadEntry:d}}function na(e){let t=Tn(e.pluginId),n=In(),o=Re(),r=Ce(),s=Je(),d=Ae(),a=_e(o?.scope,r).threadId,l=ta(e.subPath),c=Ho(),[p,m]=g(!1),f=Mo(e.projectId,p),b=S(null),w=S(null),v=x(()=>{b.current?.focus()},[]),y=S({setAutoCleanupEnabled:A=>{},setSttKeyConfigured:A=>{},setAvailableSttProviders:A=>{},updateAudioPrefsIfChanged:A=>{},refreshStatus:()=>{}}),I=Fo({rpc:t,setAutoCleanupEnabled:A=>y.current.setAutoCleanupEnabled(A),setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,setSttKeyConfigured:A=>y.current.setSttKeyConfigured(A),setAvailableSttProviders:A=>y.current.setAvailableSttProviders(A),updateAudioPrefsIfChanged:A=>y.current.updateAudioPrefsIfChanged(A),onErrorNotice:A=>c.flashStatusNotice(A)}),h=Oo({rpc:t,mountedRef:I.mountedRef,composerProviderId:o?.providerId,composerFamilyId:o?.familyId,selectedProviderId:f.selectedProviderId,setSelectedProviderId:f.setSelectedProviderId,selectedModelId:f.selectedModelId,setSelectedModelId:f.setSelectedModelId,userManuallySelectedModel:f.userManuallySelectedModel,onManualModelSelect:f.markUserManuallySelected,savedLlmSettings:I.savedLlmSettings,onModelsRealtimeRefresh:I.refreshStatus,onErrorNotice:A=>c.flashStatusNotice(A)}),R=Uo({rpc:t,mountedRef:I.mountedRef,projectId:e.projectId,activeThreadId:a,sttProvider:f.sttProvider,setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,setInputText:f.setInputText,refreshStatus:I.refreshStatus,flashStatusNotice:c.flashStatusNotice,startSession:e.startSession});y.current.setAutoCleanupEnabled=h.setAutoCleanupEnabled,y.current.setSttKeyConfigured=R.setSttKeyConfigured,y.current.setAvailableSttProviders=R.setAvailableSttProviders,y.current.updateAudioPrefsIfChanged=R.updateAudioPrefsIfChanged,y.current.refreshStatus=I.refreshStatus;let P=jo({rpc:t,mountedRef:I.mountedRef,composer:n,navigate:s,projectId:e.projectId,activeThreadId:a,inputText:f.inputText,setInputText:f.setInputText,outputText:f.outputText,setOutputText:f.setOutputText,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,resultHistoryIdRef:f.resultHistoryIdRef,updateResultHistoryId:f.updateResultHistoryId,selectedPresetId:f.selectedPresetId,setSelectedPresetId:f.setSelectedPresetId,selectedToneId:f.selectedToneId,setSelectedToneId:f.setSelectedToneId,selectedPromptStyle:f.selectedPromptStyle,setSelectedPromptStyle:f.setSelectedPromptStyle,targetLanguage:f.targetLanguage,setTargetLanguage:f.setTargetLanguage,customPrompt:f.customPrompt,setCustomPrompt:f.setCustomPrompt,activeProvider:h.activeProvider,activeModelId:h.activeModel?.id,setSettingsOpen:l.setSettingsOpen,setActiveTab:l.setActiveTab,setPendingLoadEntry:l.setPendingLoadEntry,flashStatusNotice:c.flashStatusNotice,flashInsertNotice:c.flashInsertNotice,onPasteUnavailable:v}),C=R.isStarting||R.isRecording||R.isTranscribing||P.isRefining;return E(()=>{m(C)},[C]),E(()=>{h.loadAvailableModels()},[h.loadAvailableModels]),{rpc:t,visibility:d,nav:l,notices:c,draft:f,sync:I,models:h,voice:R,actions:P,draftInputRef:b,customPromptInputRef:w}}function Jt(e){X();let t=na(e),[n,o]=g(!1),[r,s]=g(null),d=at({onCopied:()=>t.notices.flashStatusNotice("Selected text copied to clipboard!"),onCopyFailed:()=>t.notices.flashStatusNotice("Failed to copy to clipboard.",3e3)}),a=x(()=>{t.nav.setSettingsOpen(!1),t.voice.updateAudioPrefsIfChanged(ve()),t.sync.loadStudioSettings(),t.sync.refreshStatus(),t.models.loadAvailableModels()},[t.models,t.nav,t.sync,t.voice]),l=x(v=>{if(!(v.ctrlKey||v.metaKey))return;let y=v.key.toLowerCase();y==="k"?(v.preventDefault(),t.nav.setSettingsOpen(!1),t.nav.setActiveTab("studio"),t.draft.setSelectedPresetId(T.custom),setTimeout(()=>t.customPromptInputRef.current?.focus(),0)):y==="enter"&&!t.nav.settingsOpen&&t.nav.activeTab==="studio"&&(v.preventDefault(),t.actions.handleRefineRef.current())},[t.actions.handleRefineRef,t.customPromptInputRef,t.draft,t.nav]);if(e.projectId&&!t.visibility.showInProjects)return i(io,{pluginId:e.pluginId,headerActions:e.headerActions,reenablingProjectTab:n,reenableError:r,onReenable:()=>{e.pluginId&&(o(!0),s(null),Qe(e.pluginId,{showInProjects:!0}).catch(v=>s(v instanceof Error?v.message:"Could not update plugin settings.")).finally(()=>o(!1)))}});let{activeProvider:c,activeModel:p,providerOptions:m}=t.models,f=ee.find(v=>v.id===t.draft.selectedToneId)?.label??t.draft.selectedToneId,b=te.find(v=>v.id===t.draft.selectedPromptStyle)?.label??t.draft.selectedPromptStyle,w=!!(!t.actions.isRefining&&t.draft.inputText.trim()&&p&&(t.draft.selectedPresetId!==T.custom||t.draft.customPrompt.trim()));return u("div",{className:"ds-container",onKeyDown:l,children:[i("style",{children:Oe}),i(oo,{projectId:e.projectId,settingsOpen:t.nav.settingsOpen,activeTab:t.nav.activeTab,headerActions:e.headerActions,onSelectTab:v=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen&&a(),t.nav.setActiveTab(v)},onToggleSettings:()=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen?a():t.nav.setSettingsOpen(!0)}}),t.nav.pendingLoadEntry?i(ro,{onCancel:()=>t.nav.setPendingLoadEntry(null),onConfirm:()=>t.actions.applyHistoryEntryToStudio(t.nav.pendingLoadEntry)}):null,t.nav.settingsOpen?i(Do,{rpc:t.rpc,pluginId:e.pluginId,onBack:a}):t.nav.activeTab==="history"?u("div",{className:"ds-history-tab-panel",children:[i(qn,{rpc:t.rpc,projectId:e.projectId,onLoadIntoStudio:v=>{t.draft.inputText.trim()||t.draft.outputText.trim()?t.nav.setPendingLoadEntry(v):t.actions.applyHistoryEntryToStudio(v)},onInsertIntoComposer:t.actions.insertTextIntoComposer,onOpenSettings:()=>t.nav.setSettingsOpen(!0),onStatusNotice:t.notices.flashStatusNotice}),i(zt,{className:"ds-panel-foot ds-history-foot",insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice})]}):u("div",{className:"ds-studio-workspace",children:[u("main",{className:"ds-stage",children:[i(co,{dictationError:t.voice.dictationError,showMissingKeyBanner:!!(ne(t.draft.sttProvider)&&!t.voice.sttKeyConfigured&&!t.voice.dictationError),modelErrorMessage:c?.error||t.models.modelsLoadError,sttProvider:t.draft.sttProvider,onSwitchToSystemStt:()=>t.voice.handleSttProviderChange("system")}),i(uo,{inputText:t.draft.inputText,isCopiedInput:t.actions.isCopiedInput,textareaRef:t.draftInputRef,onChange:t.draft.setInputText,onPaste:()=>void t.actions.handlePasteInput(),onCopy:()=>void t.actions.handleCopyInput(),onClear:t.actions.handleClearDraft,onContextMenu:d.handleContextMenu}),i("div",{className:"ds-pipeline-bridge","aria-hidden":"true",children:i("span",{className:"ds-pipeline-chip",children:jt(t.draft.selectedPresetId,f,t.draft.targetLanguage,b)})}),i(po,{outputText:t.draft.outputText,showDiff:t.actions.showDiff,diffTokens:t.actions.diffTokens,isCopiedOutput:t.actions.isCopiedOutput,insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice,lastUsedModel:t.actions.lastUsedModel,onSetShowDiff:t.actions.setShowDiff,onReplaceInput:t.actions.handleReplaceInput,onCopy:()=>void t.actions.handleCopyOutput(),onClear:t.actions.handleClearResult,onChange:t.draft.setOutputText,onContextMenu:d.handleContextMenu})]}),i(lo,{sttProvider:t.draft.sttProvider,sttModel:t.draft.sttModel,sttKeyConfigured:t.voice.sttKeyConfigured,visibleSttOptions:t.voice.visibleSttOptions,isCurrentSttAvailable:t.voice.isCurrentSttAvailable,isStarting:t.voice.isStarting,isRecording:t.voice.isRecording,isTranscribing:t.voice.isTranscribing,recordingSeconds:t.voice.recordingSeconds,audioLevel:t.voice.audioLevel,onToggleDictation:()=>void t.voice.handleToggleDictation(),onSttProviderChange:t.voice.handleSttProviderChange,onSttModelChange:t.voice.handleSttModelChange,selectedPresetId:t.draft.selectedPresetId,selectedToneId:t.draft.selectedToneId,selectedPromptStyle:t.draft.selectedPromptStyle,targetLanguage:t.draft.targetLanguage,customPrompt:t.draft.customPrompt,customPromptInputRef:t.customPromptInputRef,isRefining:t.actions.isRefining,canRefine:w,onSelectPreset:t.draft.setSelectedPresetId,onSelectTone:t.draft.setSelectedToneId,onSelectPromptStyle:t.draft.setSelectedPromptStyle,onTargetLanguageChange:t.draft.setTargetLanguage,onCustomPromptChange:t.draft.setCustomPrompt,providerOptions:m,selectedGroupedModelValue:c&&p?je(c.id,p.key||p.id):"",hasAnyModels:m.some(v=>v.models.length>0),isLoadingModels:t.models.isLoadingModels,lastUsedModel:t.actions.lastUsedModel,autoCleanupEnabled:t.models.autoCleanupEnabled,activeModelSummary:p?p.label||p.id:c?.displayName??"",onModelChange:t.models.handleGroupedModelChange,onRefreshModels:()=>t.models.loadAvailableModels({refresh:!0}),onToggleAutoCleanup:t.models.handleToggleAutoCleanup,onRefine:()=>void t.actions.handleRefine(),onInsertIntoComposer:()=>t.actions.insertTextIntoComposer(t.draft.outputText||t.draft.inputText),hasInputOrOutput:!!(t.draft.inputText||t.draft.outputText),hasOutput:!!t.draft.outputText})]}),i(dt,{menu:d.menu,menuRef:d.menuRef,onCopy:()=>void d.handleCopySelection()})]})}var xu=sn(e=>{X(),e.composer.customize({id:"draft-studio-mic",actions:[{id:"draft-studio-mic",component:Nn}]}),e.slots.navPanel?.({id:de,title:"Draft Studio",icon:"Sparkles",path:de,component:Jt}),e.slots.projectTab?.({id:Xe,label:"Draft Studio",icon:"Sparkles",order:50,global:!1,header:"custom",detachable:!0,component:Jt,detachedPlaceholder:Vo}),e.slots.settingsSection?.({id:"draft-studio-visibility",title:"Where Draft Studio Appears",description:"Choose whether Draft Studio appears inside projects and in chat composers.",component:ft}),e.slots.commandPaletteAction?.({id:"open-draft-studio",title:"Draft Studio: Open Canvas",isAvailable:()=>!0,run:t=>{if(Tt("studio"),typeof t.toPluginPanel=="function"){t.toPluginPanel(de);return}t.navigate?.(`/${de}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-history",title:"Draft Studio: Open History",isAvailable:()=>!0,run:t=>{if(Tt("history"),typeof t.toPluginPanel=="function"){t.toPluginPanel(de,{subPath:Te});return}t.navigate?.(`/${de}/${Te}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-project",title:"Draft Studio: Open in This Project",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&typeof t.toProject=="function"&&t.toProject(t.projectId,{tabId:Xe})}})});export{de as DRAFT_STUDIO_PANEL_PATH,Xe as DRAFT_STUDIO_PROJECT_TAB_ID,xu as default};
