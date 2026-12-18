function Jt(){let e=globalThis.__ZCC_PLUGIN_HOST__;if(!e)throw new Error("plugin host is not available");return e}function ce(){return globalThis.__ZCC_PLUGIN_RUNTIME__??{}}function Ue(e){throw new Error(`${e} is not available until the host plugin runtime is installed`)}async function Qt(e,t,n){return Jt().callRpc(e,t,n)}async function pt(e,t){return Jt().setSettings(e,t)}function en(e){return{__zccPluginApp:!0,setup:e}}function De(){return ce().useRpc?.()??Ue("useRpc")}function mt(e,t){ce().useRealtime?.(e,t)}function ft(){return ce().useSettings?.()??{values:void 0,isLoading:!0}}function gt(){return ce().useZccContext?.()??{projectId:null,threadId:null}}function bt(){return ce().useZccNavigate?.()??Ue("useZccNavigate")}function ke(){return ce().useComposer?.()??Ue("useComposer")}function vt(){return ce().useComposerView?.()??Ue("useComposerView")}var ht="zcc:draft-studio:switch-studio-tab",Ve=null;function yt(e){if(Ve=e,typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent(ht,{detail:{tab:e}}))}catch{}}function tn(){let e=Ve;return Ve=null,e}function nn(e){if(typeof window>"u"||typeof window.addEventListener!="function")return()=>{};let t=n=>{let o=n.detail;(o?.tab==="studio"||o?.tab==="history")&&(Ve=null,e(o.tab))};return window.addEventListener(ht,t),()=>window.removeEventListener(ht,t)}function xt(e,t){if(typeof e=="boolean")return e;if(typeof e=="string"){let n=e.trim().toLowerCase();if(n==="true")return!0;if(n==="false")return!1}return t}function on(e){let t=e??{};if((t.legacyMicScope==="main"||t.legacyMicScope==="projects")&&t.micVisibility===void 0&&(t.composerMicEnabled===void 0||xt(t.composerMicEnabled,!0)===!0))return t.legacyMicScope;if(t.composerMicEnabled!==void 0||typeof t.micVisibility!="string")return;let n=t.micVisibility.trim().toLowerCase();if(n==="off"||n==="false")return"off";if(n==="main"||n==="projects"||n==="both")return n;if(n==="true")return"both"}function Oo(e){let t=e??{};if(t.composerMicEnabled!==void 0)return xt(t.composerMicEnabled,!0);let n=on(t);return n!=="off"}function rn(e,t){return e.composerMicEnabled?e.legacyMicScope==="main"?!t:e.legacyMicScope==="projects"?t:e.legacyMicScope!=="off":!1}function St(e){let t=e??{},n=on(t),o={showInProjects:xt(t.showInProjects,!0),composerMicEnabled:Oo(t)};return(n==="main"||n==="projects")&&(o.legacyMicScope=n),o}var Ho=["audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus","audio/mp4"];var Y=class extends Error{code;constructor(t,n){super(n),this.name="RecordingError",this.code=t}};function jo(e){return Ho.find(t=>e(t))??null}var Fo="audio/webm";function sn(){return{getUserMedia:e=>navigator.mediaDevices.getUserMedia(e),createRecorder:(e,t)=>new MediaRecorder(e,t?{mimeType:t}:void 0),isTypeSupported:e=>typeof MediaRecorder<"u"&&MediaRecorder.isTypeSupported(e)}}async function Uo(e,t){let n=t&&t!=="default"?t:void 0,o=n?{audio:{deviceId:{exact:n}}}:{audio:!0};try{return await e.getUserMedia(o)}catch(i){let s=i instanceof Error?i.name:"";if(s==="NotAllowedError"||s==="SecurityError")throw new Y("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.");if(n&&(s==="OverconstrainedError"||s==="NotFoundError"))try{return await e.getUserMedia({audio:!0})}catch(d){let a=d instanceof Error?d.name:"";if(a==="NotAllowedError"||a==="SecurityError")throw new Y("MIC_DENIED","Microphone access was denied. Allow it for Zana in system settings, then try again.")}throw new Y("MIC_UNAVAILABLE","No microphone is available. Connect one and try again.")}}function wt(e){return new Promise((t,n)=>{let o=new FileReader;o.onload=()=>{let i=typeof o.result=="string"?o.result:"";t(i.slice(i.indexOf(",")+1))},o.onerror=()=>n(new Y("RECORDING_FAILED","The recording could not be read.")),o.readAsDataURL(e)})}async function Vo(e,t){let n=new Blob(e,{type:t});return{base64:await wt(n),mimeType:n.type||t}}function zo(e,t){if(!(e>0&&Number.isFinite(e)))return()=>{};let n=setTimeout(t,e);return()=>clearTimeout(n)}var Bo="That recording is too large to transcribe. Keep dictation shorter and try again.";function $o(e,t){let n=Math.max(t,e),o=[],i=0,s=!1;return{chunks:o,get overflowed(){return s},add(d){return d.size===0||s?"ignored":i+d.size>n?(s=!0,"overflow"):(o.push(d),i+=d.size,i>=e?"limit-reached":"accepted")}}}function Go(e,t){let n=new Promise((o,i)=>{e.onstop=()=>o(),e.onerror=()=>{let s=new Y("RECORDING_FAILED","Recording stopped unexpectedly. Try again.");t(s),i(s)}});return n.catch(()=>{}),n}function Wo(e,t,n,o){let i=Go(e,o);return e.ondataavailable=s=>{let d=t.add(s.data);(d==="limit-reached"||d==="overflow")&&n()},e.start(1e3),i}async function Yo(e,t,n,o){try{await e}finally{t()}if(n.overflowed)throw new Y("RECORDING_FAILED",Bo);return Vo(n.chunks,o)}function qo(e){let t=()=>{};return{stopRecorder(){t(),e.state!=="inactive"&&e.stop()},armTimer(n,o){t=zo(n,o)}}}function Ko(e,t){let n=null;return{attach(o){n=o},detach(){n=null},autoStop(){e();let o=n?.onAutoStop;n&&(n.onAutoStop=void 0),o?.()},fail(o){e(),t();let i=n?.onError;n=null,i?.(o)}}}function Zo(e,t,n,o){let i=$o(o.maxBytes??9437184,o.hardMaxBytes??10485760),{stopRecorder:s,armTimer:d}=qo(e),a=Ko(s,t);d(o.maxDurationMs??12e4,a.autoStop);let l=Wo(e,i,a.autoStop,a.fail),c={onError:o.onError,onAutoStop:o.onAutoStop,async stop(){s();try{return await Yo(l,t,i,e.mimeType||n)}finally{a.detach()}},cancel(){s(),t(),a.detach()}};return a.attach(c),c}var ue=e=>Xo(sn(),e);async function Xo(e=sn(),t={}){let n=await Uo(e,t.deviceId),o=Jo(n),i=n.getTracks(),s,d=()=>{for(let a of i)s&&a.removeEventListener?.("ended",s);o?.close(),i.forEach(a=>a.stop())};try{let a=jo(e.isTypeSupported)??Fo,l=e.createRecorder(n,a),c=Zo(l,d,a,t);return c.getAudioLevel=()=>o?.level()??null,s=()=>{let p=c.onError;c.cancel(),p?.(new Y("MIC_UNAVAILABLE","Microphone disconnected. Check your device and try again."))},i.forEach(p=>p.addEventListener?.("ended",s)),c}catch(a){throw d(),a instanceof Y?a:new Y("RECORDING_FAILED",a instanceof Error?a.message:"The recording could not be started.")}}function Jo(e){let t;try{t=new AudioContext;let n=t.createMediaStreamSource(e),o=t.createAnalyser();o.fftSize=256,n.connect(o);let i=new Uint8Array(o.fftSize),s=t,d=!1;return{level(){if(s.state&&s.state!=="running")return null;o.getByteTimeDomainData(i);let a=i.reduce((l,c)=>l+((c-128)/128)**2,0)/i.length;return Math.min(1,Math.sqrt(a)*5)},close(){d||(d=!0,n.disconnect(),s.close().catch(a=>console.error("Draft Studio audio meter cleanup failed",a)))}}}catch(n){return t&&t.close().catch(o=>console.error("Draft Studio audio meter cleanup failed",o)),console.warn("Draft Studio audio meter unavailable",n),null}}var k=globalThis.__ZCC_HOST_REACT__;var js=k.Children,Fs=k.Component,Us=k.Fragment,Vs=k.StrictMode,zs=k.Suspense,Bs=k.cloneElement,$s=k.createContext,Gs=k.createElement,Ws=k.createRef,Ys=k.forwardRef,qs=k.isValidElement,Ks=k.lazy,Zs=k.memo,Xs=k.startTransition,h=k.useCallback,Js=k.useContext,Qs=k.useDebugValue,ea=k.useDeferredValue,T=k.useEffect,ta=k.useId,na=k.useImperativeHandle,oa=k.useInsertionEffect,ra=k.useLayoutEffect,N=k.useMemo,an=k.useReducer,y=k.useRef,g=k.useState,ia=k.useSyncExternalStore,sa=k.useTransition,aa=k.version;var F="default";function Qo(e){if(typeof e!="string")return F;let t=e.trim().slice(0,256);return!t||t===F?F:t}function er(e){return typeof e!="string"?"":e.trim().slice(0,200)}function tr(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function nr(e){let t=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;return Number.isFinite(t)?Math.round(Math.min(100,Math.max(0,t))):75}function oe(e){let t=e??{},n=Qo(t.micDeviceId);return{micDeviceId:n,micLabel:n===F?"":er(t.micLabel),soundCuesEnabled:tr(t.soundCuesEnabled),soundCuesVolume:nr(t.soundCuesVolume)}}var ze="draftStudio.transcribe",pe="draftStudio.status",dn="draftStudio.rephrase",ln="draftStudio.availableModels",me="draftStudio.settings.get",re="draftStudio.settings.update",cn="draftStudio.history.list",un="draftStudio.history.star",pn="draftStudio.history.delete",Be="draftStudio.history.clear",mn="draftStudio.history.projects",$e="draftStudio:settingsChanged",Ge="draftStudio:modelsUpdated",fn="draftStudio:historyChanged",K={state:"draftStudio.localWhisper.state",installRuntime:"draftStudio.localWhisper.installRuntime",cancelRuntimeInstall:"draftStudio.localWhisper.cancelRuntimeInstall",downloadModel:"draftStudio.localWhisper.downloadModel",cancelModelDownload:"draftStudio.localWhisper.cancelModelDownload",removeModel:"draftStudio.localWhisper.removeModel",selectModel:"draftStudio.localWhisper.selectModel",start:"draftStudio.localWhisper.start",stop:"draftStudio.localWhisper.stop"};var gn=["standard","grammar","casual","conversational","formal","technical","custom"];function We(e){if(Array.isArray(e?.availableSttProviders)){let n=new Set(e.availableSttProviders.filter(o=>typeof o=="string"&&o.length>0));return n.add("system"),Array.from(n)}let t=["system"];return typeof e?.sttProvider=="string"&&e.sttProvider.length>0&&e.sttProvider!=="system"&&e.sttKeyConfigured===!0&&t.push(e.sttProvider),t}var ie="draft-studio",Ye="draft-studio",Se="history";function fe(e,t){let n=t.trim();return n?e?/\s$/.test(e)?`${e}${n}`:`${e} ${n}`:n:e}var bn="zcc:draft-studio:audio-prefs:v1";function It(){try{if(typeof localStorage>"u")return null;let e=localStorage.getItem(bn);if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"||Array.isArray(t)?null:oe(t)}catch{return null}}function ge(){return It()??oe({})}function be(e){let t=oe(e);try{typeof localStorage<"u"&&localStorage.setItem(bn,JSON.stringify({micDeviceId:t.micDeviceId,micLabel:t.micDeviceId===F?"":t.micLabel,soundCuesEnabled:String(t.soundCuesEnabled),soundCuesVolume:String(t.soundCuesVolume)}))}catch{}return t}var or="No speech detected.",Tt={phase:"idle",notice:null,error:null};function vn(e,t){switch(t.type){case"START":return e.phase==="idle"||e.phase==="error"?{phase:"starting",notice:null,error:null}:e;case"STARTED":return e.phase==="starting"?{...e,phase:"recording"}:e;case"STOP":return e.phase==="recording"||e.phase==="starting"?{phase:"processing",notice:null,error:null}:e;case"CANCEL":return e.phase==="recording"||e.phase==="starting"?{...Tt}:e;case"SUCCESS":case"NO_SPEECH":return e.phase!=="processing"?e:{phase:"idle",notice:t.type==="NO_SPEECH"?or:t.notice,error:null};case"CLEAR_NOTICE":return e.notice?{...e,notice:null}:e;case"FAILURE":return{phase:"error",notice:null,error:t.message}}}var we="draft-studio";function rr(e){return we}function ir(){try{let e=Qt;return typeof e=="function"?e:void 0}catch{return}}function sr(){try{return typeof ft=="function"?ft():null}catch{return null}}function Ie(){try{return typeof vt=="function"?vt():null}catch{return null}}function Te(){try{return typeof gt=="function"?gt():null}catch{return null}}function qe(){try{return typeof bt=="function"?bt():null}catch{return null}}function hn(){try{return typeof ke=="function"?ke():null}catch{return null}}function ar(){try{return typeof De=="function"?De():null}catch{return null}}function yn(e){let t=ar(),n=y(t);n.current=t;let o=y(e);return o.current=e,N(()=>({async call(i,s){let d=ir(),a=s!==void 0,l=async()=>{if(!d)throw new Error("Draft Studio RPC is unavailable in this environment.");return a?await d(we,i,s):await d(we,i)};if(o.current&&o.current!==we&&d)return l();let c=n.current;if(c)try{return a?await c.call(i,s):await c.call(i)}catch(p){if(d&&p instanceof Error&&/unknown rpc/i.test(p.message))return l();throw p}return l()}}),[])}function se(e,t){try{typeof mt=="function"&&mt(e,t)}catch{}}function Re(){let t=sr()?.values,n=St(t),[o,i]=g(null);return T(()=>{i(null)},[n.showInProjects,n.composerMicEnabled,n.legacyMicScope]),se($e,s=>{s&&typeof s=="object"&&i(St(s))}),o??n}async function Ke(e,t){if(typeof pt!="function")throw new Error("Plugin settings API is unavailable in this environment.");await pt(rr(e),t)}var dr={start:[{frequency:523.25,offsetSec:0,durationSec:.11,type:"sine",peakFactor:.9},{frequency:659.25,offsetSec:.075,durationSec:.14,type:"sine",peakFactor:1}],stop:[{frequency:493.88,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85}],complete:[{frequency:659.25,offsetSec:0,durationSec:.1,type:"sine",peakFactor:.85},{frequency:783.99,offsetSec:.075,durationSec:.16,type:"sine",peakFactor:1}],error:[{frequency:329.63,offsetSec:0,durationSec:.12,type:"triangle",peakFactor:.9},{frequency:246.94,offsetSec:.095,durationSec:.16,type:"triangle",peakFactor:.9}]},Ze=null;function lr(){if(typeof window>"u")return null;let e=window.AudioContext??window.webkitAudioContext;return e?((!Ze||Ze.state==="closed")&&(Ze=new e),Ze):null}function xn(e,t,n){let o=e.currentTime,i=dr[t],s=null,d=0;for(let a of i){let l=e.createOscillator(),c=e.createGain(),p=o+a.offsetSec,m=p+a.durationSec,f=a.offsetSec+a.durationSec+.02,b=n*(a.peakFactor??1);f>=d&&(d=f,s=l),l.type=a.type??"sine",l.frequency.setValueAtTime(a.frequency,p),c.gain.setValueAtTime(1e-4,p),c.gain.exponentialRampToValueAtTime(Math.max(2e-4,b),p+.015),c.gain.exponentialRampToValueAtTime(1e-4,m),l.connect(c),c.connect(e.destination),l.start(p),l.stop(m+.02)}return{finalOsc:s,totalDurationSec:d}}function Sn(e,t){let n=Math.ceil(t*1e3)+40;return new Promise(o=>{let i=!1,s=null,d=()=>{i||(i=!0,s!==null&&clearTimeout(s),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("ended",d),o())};if(e&&typeof e.addEventListener=="function")e.addEventListener("ended",d,{once:!0});else if(e&&"onended"in e){let a=e.onended;e.onended=function(l){typeof a=="function"&&a.call(this,l),d()}}s=setTimeout(d,n)})}async function cr(e){if(e.state!=="suspended")return e.state==="running";let t=null;try{return await Promise.race([e.resume(),new Promise(n=>{t=setTimeout(n,750)})]),e.state!=="suspended"}catch{return!1}finally{t!==null&&clearTimeout(t)}}function V(e,t){if(!t.enabled)return null;let n=Math.min(100,Math.max(0,t.volume));if(!Number.isFinite(n)||n<=0)return null;try{let o=lr();if(!o)return null;let i=n/100*.2;if(o.state==="suspended")return(async()=>{if(!await cr(o))return;let{finalOsc:l,totalDurationSec:c}=xn(o,e,i);await Sn(l,c)})().catch(()=>{});let{finalOsc:s,totalDurationSec:d}=xn(o,e,i);return Sn(s,d)}catch{return null}}var Rt=16e3,wn=44,Me=2,ur="This recording couldn't be prepared for Local Whisper. Try again.",pr=async(e,t)=>{let o=await new OfflineAudioContext(1,1,t).decodeAudioData(e),i=Array.from({length:o.numberOfChannels},(s,d)=>o.getChannelData(d));return{sampleRate:o.sampleRate,channels:i}};function mr(e){if(e.length===0)return new Float32Array(0);if(e.length===1)return e[0];let t=Math.min(...e.map(o=>o.length)),n=new Float32Array(t);for(let o=0;o<t;o+=1){let i=0;for(let s of e)i+=s[o];n[o]=i/e.length}return n}function fr(e,t){let n=e.length*Me,o=new Uint8Array(wn+n),i=new DataView(o.buffer),s=(d,a)=>{for(let l=0;l<a.length;l+=1)i.setUint8(d+l,a.charCodeAt(l))};s(0,"RIFF"),i.setUint32(4,36+n,!0),s(8,"WAVE"),s(12,"fmt "),i.setUint32(16,16,!0),i.setUint16(20,1,!0),i.setUint16(22,1,!0),i.setUint32(24,t,!0),i.setUint32(28,t*Me,!0),i.setUint16(32,Me,!0),i.setUint16(34,8*Me,!0),s(36,"data"),i.setUint32(40,n,!0);for(let d=0;d<e.length;d+=1){let a=Math.max(-1,Math.min(1,e[d]));i.setInt16(wn+d*Me,a<0?a*32768:a*32767,!0)}return o}function gr(e){let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o+=1)n[o]=t.charCodeAt(o);return n.buffer}async function br(e,t=pr){let n;try{let o=await t(gr(e.base64),Rt);if(o.sampleRate!==Rt)throw new Error("decoder ignored the requested sample rate");n=fr(mr(o.channels),Rt)}catch{throw new Y("RECORDING_FAILED",ur)}return{base64:await wt(new Blob([n],{type:"audio/wav"})),mimeType:"audio/wav"}}async function Xe(e,t,n=br){return(await e.call(pe).catch(()=>null))?.audioFormat==="wav"?n(t):t}var vr="Draft Studio returned an unexpected response. Try again.",hr="Dictation failed. Try again.",yr=4e3;function xr(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function Sr(e){return typeof e=="object"&&e!==null&&!("ok"in e&&"status"in e)}function Ne(e,t){if(e==null)return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0};if(e==="global"||typeof e=="object"&&e.kind==="global"){let n=typeof e=="object"?e:null;return{projectId:n?.projectId||void 0,threadId:n?.threadId||void 0}}if(typeof e=="object"){let n="projectId"in e&&e.projectId!==void 0,o="threadId"in e&&e.threadId!==void 0;return{projectId:(n?e.projectId:t?.projectId)||void 0,threadId:(o?e.threadId:t?.threadId)||void 0}}return{projectId:t?.projectId||void 0,threadId:t?.threadId||void 0}}async function wr(e,t,n){let o=await Xe(e,t),i=await e.call(ze,{audio:o.base64,mimeType:o.mimeType,source:"composer",...n.projectId?{projectId:n.projectId}:{},...n.threadId?{threadId:n.threadId}:{},...typeof n.audioDurationMs=="number"?{audioDurationMs:n.audioDurationMs}:{}});if(!xr(i))throw new Error(vr);return i}function In(e){return e instanceof Error&&e.message?e.message:hr}function Ce(e){return{enabled:e.soundCuesEnabled,volume:e.soundCuesVolume}}function Ir(e,t,n,o=ge()){if(!e.ok){V("error",Ce(o)),n({type:"FAILURE",message:e.message});return}if(e.status==="no-speech"){n({type:"NO_SPEECH"});return}V("complete",Ce(o)),t.updateText(s=>fe(s,e.text)),t.focus();let i=e.refineNotice?`Inserted the raw transcript. ${e.refineNotice.message}`:"Added to draft.";n({type:"SUCCESS",notice:i})}function Tr(e,t,n,o){return t()?(e.onError=i=>{t()&&o(i)},e.onAutoStop=()=>{t()&&n()},e):(e.cancel(),null)}function Rr(e,t,n,o,i,s){let d=a=>{V("error",Ce(s())),i({type:"FAILURE",message:In(a)})};return e.then(a=>{if(!a)return null;let l=Tr(a,n,o,c=>{t.current=null,d(c)});return l&&(t.current=l),l},a=>(n()&&d(a),null))}function Cr(e,t,n){let o=y(null),i=y(null),s=y(0),d=y(!0),a=h(()=>{s.current++,i.current=null,o.current&&(o.current.cancel(),o.current=null),t({type:"CANCEL"})},[t]);T(()=>(d.current=!0,()=>{d.current=!1,a()}),[a]);let l=h(async()=>{let f=i.current?await i.current:o.current;return o.current=null,f},[]),c=h(async(f,b)=>{let v=++s.current,w=()=>d.current&&s.current===v,S=V("start",Ce(b)),x=Rr((async()=>S&&(await S,!w())?null:await(b.micDeviceId!==F?e({deviceId:b.micDeviceId}):e()))(),o,w,f,t,n);i.current=x,await x&&w()&&t({type:"STARTED"}),i.current===x&&(i.current=null)},[t,n,e]),p=h(()=>d.current,[]),m=h(()=>o.current?.getAudioLevel?.()??null,[]);return{start:c,takeSession:l,cancel:a,isMounted:p,getAudioLevel:m}}function Tn({startSession:e=ue,noticeDurationMs:t=yr}={}){let n=ke(),o=Ie(),i=Te(),s=De(),d=y(s);d.current=s;let[a,l]=an(vn,Tt),c=y(a.phase);c.current=a.phase;let p=y(null),m=y(ge()),f=y(null),b=h(()=>m.current,[]),{start:v,takeSession:w,cancel:S,isMounted:I,getAudioLevel:x}=Cr(e,l,b),[P,E]=g(null),[D,A]=g(0),[_,z]=g(!1),G=y({});G.current=Ne(o?.scope,i),T(()=>{let C=!0;return d.current.call(me).then(L=>{if(!C||!Sr(L))return;let W=be(L);p.current=W,(c.current==="idle"||c.current==="error")&&(m.current=W)}).catch(()=>{}),()=>{C=!1}},[]),T(()=>{if(a.phase!=="recording"){E(null),A(0);return}let C=Date.now();f.current=C;let L=()=>{E(x()),A(Math.floor((Date.now()-C)/1e3))};L();let W=setInterval(L,100);return()=>clearInterval(W)},[x,a.phase]),T(()=>{if(!a.notice)return;let C=setTimeout(()=>{l({type:"CLEAR_NOTICE"})},t);return()=>clearTimeout(C)},[t,a.notice]);let M=h(()=>{l({type:"CLEAR_NOTICE"})},[]),B=h(async()=>{let C=m.current,L=f.current;f.current=null;let W=L!==null?Math.max(0,Date.now()-L):void 0;l({type:"STOP"});let te=await w();if(!(!I()||!te))try{let ne=await te.stop();if(!I())return;V("stop",Ce(C));let he=await wr(s,ne,{...G.current,audioDurationMs:W});if(!I())return;Ir(he,n,l,C)}catch(ne){if(!I())return;V("error",Ce(C)),l({type:"FAILURE",message:In(ne)})}},[n,I,s,w]),$=h(async()=>{let C=It()??p.current??oe({});m.current=C,z(!1),l({type:"START"}),await v(()=>{z(!0),B()},C)},[B,v]),X=h(()=>{a.phase==="recording"||a.phase==="starting"?B():a.phase!=="processing"&&$()},[$,B,a.phase]);return{phase:a.phase,error:a.error,notice:a.notice,level:P,seconds:D,autoStopped:_,onClick:X,cancel:S,clearNotice:M,beginDictation:$,finishDictation:B}}var Ct=`/* Base Container */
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
`;var Rn="zcc-ext-draft-studio-styles";function Z(){if(typeof document>"u")return;let e=document.getElementById(Rn);e||(e=document.createElement("style"),e.id=Rn,document.head.appendChild(e)),e.textContent!==Ct&&(e.textContent=Ct)}var Cn=globalThis.__ZCC_HOST_REACT__,j=Cn.Fragment;function r(e,t,n){return Cn.createElement(e,n===void 0?t:{...t,key:n})}var u=r;var Ar="Dictation",Pr={idle:"Start dictation",starting:"Stop dictation",recording:"Stop dictation",processing:"Transcribing",error:"Start dictation"},En={position:"absolute",width:1,height:1,padding:0,margin:-1,overflow:"hidden",clip:"rect(0, 0, 0, 0)",whiteSpace:"nowrap",border:0};function An({startSession:e=ue}){let t=Re(),n=Ie(),o=Te(),i=!!Ne(n?.scope,o).projectId;return rn(t,i)?r(Dr,{startSession:e}):null}function Dr({startSession:e=ue}){Z();let{phase:t,error:n,notice:o,onClick:i,cancel:s,clearNotice:d,level:a,seconds:l,autoStopped:c}=Tn({startSession:e}),p=t==="starting"||t==="recording"||t==="processing",m=t==="idle"&&!!o,f=`${Math.floor(l/60)}:${String(l%60).padStart(2,"0")}`;return u("div",{className:`ds-mic ds-dictation-pill ds-phase-${t} ${m?"ds-has-notice":""}`,onClick:m?d:void 0,title:m?"Click to dismiss":void 0,children:[r("button",{type:"button",className:`ds-mic-button ds-mic-${t} ${p?"ds-pill-btn-stop":"ds-idle-icon"}`,"aria-label":Ar,"aria-pressed":t==="recording"||t==="starting",title:Pr[t],disabled:t==="processing",onClick:i,style:m?{display:"none"}:void 0,children:t==="idle"||t==="error"?r("svg",{viewBox:"0 0 24 24",width:"16",height:"16","aria-hidden":"true",focusable:"false",children:r("path",{d:"M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0h-2a5 5 0 0 1-10 0H5Zm6 9h2v-3h-2v3Z",fill:"currentColor"})}):t==="processing"?r("span",{className:"ds-mic-spinner","aria-hidden":"true"}):r("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:r("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2.5",fill:"currentColor"})})}),m?u("span",{role:"status",className:"ds-notice-content",children:[r("span",{className:"ds-notice-check",children:"\u2713"}),r("span",{className:"ds-pill-status",children:o})]}):null,t==="starting"?u(j,{children:[u("div",{className:"ds-pill-timer-badge",children:[r("div",{className:"ds-pill-dot ds-pill-dot-starting"}),r("span",{className:"ds-pill-timer-text",children:"0:00"})]}),u("div",{className:"ds-pill-center",role:"status",children:[r("span",{className:"ds-mic-spinner","aria-hidden":"true"}),r("span",{className:"ds-pill-status",children:"Requesting microphone\u2026"})]})]}):null,t==="recording"?u(j,{children:[u("div",{className:"ds-pill-timer-badge",children:[r("div",{className:"ds-pill-dot"}),u("span",{className:"ds-pill-timer-text",children:[r("span",{className:"ds-sr-only",style:En,children:"Recording "}),f]})]}),u("div",{className:"ds-pill-center",role:"status",children:[a===null?r("span",{className:"ds-sr-only",style:En,children:"Audio meter unavailable"}):null,r("span",{className:`ds-pill-waveform ${a===null?"animated":""}`,"aria-label":"Microphone audio activity",role:"meter","aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":Math.round((a??.3)*100),children:[.4,.7,1,.7,.4].map((b,v)=>r("span",{className:"ds-pill-waveform-bar",style:a!==null?{height:`${Math.max(3,a*b*20)}px`}:void 0},v))}),r("span",{className:"ds-pill-status",children:"Listening..."}),a!==null&&a<.015&&l>=5?r("span",{className:"ds-mic-quiet-warning",children:"No audio detected \u2014 check your microphone."}):null]})]}):null,t==="processing"?u(j,{children:[r("div",{className:"ds-pill-timer-badge",children:r("span",{className:"ds-pill-timer-text",children:f})}),r("div",{className:"ds-pill-center",role:"status",children:u("span",{className:"ds-pill-status",children:[r("span",{className:"ds-mic-spinner","aria-hidden":"true"})," ",c?"Recording limit reached. ":"","Transcribing and refining\u2026"]})})]}):null,t==="starting"||t==="recording"?r("button",{type:"button",className:"ds-mic-cancel ds-pill-btn-cancel",onClick:s,"aria-label":"Cancel recording",title:"Cancel recording",children:r("svg",{viewBox:"0 0 24 24",width:"12",height:"12","aria-hidden":"true",focusable:"false",children:r("path",{d:"M18 6L6 18M6 6l12 12",fill:"none",stroke:"currentColor",strokeWidth:"2.5",strokeLinecap:"round"})})}):null,t==="error"&&n?r("span",{role:"alert",className:"ds-pill-status ds-mic-error",children:n}):null]})}async function ae(e){if(!e)return!1;if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.writeText=="function")try{return await navigator.clipboard.writeText(e),!0}catch{}if(typeof document<"u"){let t=document.createElement("textarea");t.value=e,t.setAttribute("readonly",""),t.style.position="fixed",t.style.top="-9999px",t.style.left="-9999px",t.style.opacity="0";try{if(document.body.appendChild(t),t.focus(),t.select(),document.execCommand("copy"))return!0}catch{}finally{t.parentNode&&t.parentNode.removeChild(t)}}return!1}function Pn(){if(typeof navigator>"u")return"Ctrl+V";let e=navigator,t=e.userAgentData?.platform||e.platform||e.userAgent||"";return/mac|iphone|ipad|ipod/i.test(t)?"\u2318V":"Ctrl+V"}function kr(e){try{e.focus({preventScroll:!0})}catch{e.focus()}}function Mr(){if(typeof document>"u"||typeof document.execCommand!="function"||!document.body)return{status:"unavailable"};let e=document.createElement("textarea");e.setAttribute("aria-hidden","true"),e.tabIndex=-1,e.style.position="fixed",e.style.top="-9999px",e.style.left="-9999px",e.style.opacity="0";let t=!1,n="",o=s=>{t=!0,n=s.clipboardData?.getData("text/plain")||s.clipboardData?.getData("text")||""},i=document.activeElement;try{e.addEventListener("paste",o,{once:!0}),document.body.appendChild(e),kr(e);let s=document.execCommand("paste"),d=e.value||n;return d&&d.trim()?{status:"ok",text:d}:s&&t?{status:"empty"}:{status:"unavailable"}}catch{return{status:"unavailable"}}finally{if(e.removeEventListener("paste",o),e.parentNode&&e.parentNode.removeChild(e),i instanceof HTMLElement&&i!==e&&i.isConnected)try{i.focus({preventScroll:!0})}catch{}}}async function Dn(){if(typeof navigator<"u"&&navigator.clipboard&&typeof navigator.clipboard.readText=="function")try{let e=await navigator.clipboard.readText();return e&&e.trim()?{status:"ok",text:e}:{status:"empty"}}catch{}return Mr()}var Je=[{code:"auto",label:"Detect automatically"},{code:"af",label:"Afrikaans"},{code:"ar",label:"Arabic"},{code:"hy",label:"Armenian"},{code:"az",label:"Azerbaijani"},{code:"eu",label:"Basque"},{code:"be",label:"Belarusian"},{code:"bn",label:"Bengali"},{code:"bs",label:"Bosnian"},{code:"bg",label:"Bulgarian"},{code:"ca",label:"Catalan"},{code:"zh",label:"Chinese"},{code:"hr",label:"Croatian"},{code:"cs",label:"Czech"},{code:"da",label:"Danish"},{code:"nl",label:"Dutch"},{code:"en",label:"English"},{code:"et",label:"Estonian"},{code:"fi",label:"Finnish"},{code:"fr",label:"French"},{code:"gl",label:"Galician"},{code:"ka",label:"Georgian"},{code:"de",label:"German"},{code:"el",label:"Greek"},{code:"gu",label:"Gujarati"},{code:"he",label:"Hebrew"},{code:"hi",label:"Hindi"},{code:"hu",label:"Hungarian"},{code:"is",label:"Icelandic"},{code:"id",label:"Indonesian"},{code:"ga",label:"Irish"},{code:"it",label:"Italian"},{code:"ja",label:"Japanese"},{code:"kn",label:"Kannada"},{code:"kk",label:"Kazakh"},{code:"ko",label:"Korean"},{code:"lv",label:"Latvian"},{code:"lt",label:"Lithuanian"},{code:"mk",label:"Macedonian"},{code:"ms",label:"Malay"},{code:"ml",label:"Malayalam"},{code:"mt",label:"Maltese"},{code:"mr",label:"Marathi"},{code:"ne",label:"Nepali"},{code:"no",label:"Norwegian"},{code:"fa",label:"Persian"},{code:"pl",label:"Polish"},{code:"pt",label:"Portuguese"},{code:"pa",label:"Punjabi"},{code:"ro",label:"Romanian"},{code:"ru",label:"Russian"},{code:"sr",label:"Serbian"},{code:"sk",label:"Slovak"},{code:"sl",label:"Slovenian"},{code:"es",label:"Spanish"},{code:"sw",label:"Swahili"},{code:"sv",label:"Swedish"},{code:"tl",label:"Tagalog"},{code:"ta",label:"Tamil"},{code:"te",label:"Telugu"},{code:"th",label:"Thai"},{code:"tr",label:"Turkish"},{code:"uk",label:"Ukrainian"},{code:"ur",label:"Urdu"},{code:"vi",label:"Vietnamese"},{code:"cy",label:"Welsh"}],ve="en",Et=Je.filter(e=>e.code!=="auto");function de(e){if(typeof e!="string")return;let t=e.trim().toLowerCase();if(t)return Et.find(n=>n.code.toLowerCase()===t||n.label.toLowerCase()===t)}var Nr={improve:"Improve writing",executive:"Summarize",spec:"Technical spec",custom:"Custom",translate:"Translate"},_r={standard:"Standard",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom"},Qe={composer:"Composer",home:"Home",studio:"Draft Studio"},At={system:"Zana Voice","local-whisper":"Local Whisper","google-gemini":"Google Gemini",google:"Google Gemini",openai:"OpenAI",anthropic:"Anthropic",assistant:"Zana Assistant"};function kn(e){if(e.presetId==="translate"||e.targetLanguage){let o=e.targetLanguage?de(e.targetLanguage)?.label??e.targetLanguage:null;return o?`Translate \xB7 ${o}`:"Translate"}let t=e.presetId?Nr[e.presetId]:null,n=e.tone?_r[e.tone]??e.tone:null;return t==="Improve writing"&&n?`Improve \xB7 ${n}`:t||(n?`Refinement \xB7 ${n}`:"Refinement")}function et(e){return e.kind==="dictation"?"Dictation":e.kind==="dictation_cleanup"?e.presetId||e.targetLanguage?`Dictation + ${kn(e)}`:"Dictation + Cleanup":kn(e)}function tt(e){if(e===null||!Number.isFinite(e)||e<0)return null;if(e<1e3)return`${Math.round(e)}ms`;let t=Math.round(e/1e3);if(t<60)return`${t}s`;let n=Math.floor(t/60),o=t%60;return`${n}m ${String(o).padStart(2,"0")}s`}function Mn(e,t=Date.now()){let n=Math.max(0,Math.floor((t-e)/1e3));if(n<60)return"Just now";let o=Math.floor(n/60);if(o<60)return`${o}m ago`;let i=Math.floor(o/60);if(i<24)return`${i}h ago`;try{return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}catch{return`${Math.floor(i/24)}d ago`}}function Nn(e){try{return new Date(e).toLocaleString(void 0,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}catch{return String(e)}}function _n(e,t=Date.now()){let n=new Date(t);n.setHours(0,0,0,0);let o=new Date(n.getTime()-864e5),i={Today:[],Yesterday:[],Earlier:[]};for(let s of e)s.createdAt>=n.getTime()?i.Today.push(s):s.createdAt>=o.getTime()?i.Yesterday.push(s):i.Earlier.push(s);return["Today","Yesterday","Earlier"].filter(s=>i[s].length>0).map(s=>({label:s,entries:i[s]}))}function Pt(e){let t=e.trim();return`${t?t.split(/\s+/).length:0} words \xB7 ${e.length} chars`}var Lr=globalThis.__ZCC_HOST_REACT_DOM__;var Dt=Lr?.createPortal;function Or(e,t){if(e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement){let i=e.selectionStart??0,s=e.selectionEnd??0;return i!==s?e.value.slice(i,s):""}if(typeof window>"u"||typeof window.getSelection!="function")return"";let n=window.getSelection();if(!n||n.isCollapsed||n.rangeCount===0)return"";let o=n.toString();if(!o)return"";if(t){let i=n.anchorNode?t.contains(n.anchorNode):!1,s=n.focusNode?t.contains(n.focusNode):!1;if(!i&&!s)return""}return o}function Hr(e,t,n){T(()=>{if(!e)return;let o=d=>{t.current&&!t.current.contains(d.target)&&n(!1)},i=d=>{d.key==="Escape"&&(d.preventDefault(),n(!0))},s=()=>n(!1);return document.addEventListener("mousedown",o),document.addEventListener("keydown",i),window.addEventListener("scroll",s,!0),window.addEventListener("blur",s),()=>{document.removeEventListener("mousedown",o),document.removeEventListener("keydown",i),window.removeEventListener("scroll",s,!0),window.removeEventListener("blur",s)}},[e,t,n])}function jr(e){e&&e.isConnected&&typeof e.focus=="function"&&e.focus({preventScroll:!0})}function nt(e){let[t,n]=g(null),o=y(null),i=y(null),s=y(e?.onCopied),d=y(e?.onCopyFailed);s.current=e?.onCopied,d.current=e?.onCopyFailed;let a=h((p=!1)=>{let m=i.current;i.current=null,n(null),p&&jr(m)},[]),l=h(p=>{let m=Or(p.target,p.currentTarget);if(!m){i.current=null,n(null);return}p.preventDefault(),p.stopPropagation();let f=typeof document<"u"?document.activeElement:null;i.current=f instanceof HTMLElement&&f!==document.body?f:p.target instanceof HTMLElement?p.target:p.currentTarget,n({x:p.clientX,y:p.clientY,text:m})},[]),c=h(async()=>{if(!t)return;let p=t.text;a(!0),await ae(p)?s.current?.():d.current?.()},[a,t]);return Hr(!!t,o,a),{menu:t,menuRef:o,closeMenu:a,handleContextMenu:l,handleCopySelection:c}}var Ln=8,Fr=156,Ur=44,Vr=1024,zr=768;function Br(e){let t=typeof window<"u"&&window.innerWidth>0?window.innerWidth:Vr,n=typeof window<"u"&&window.innerHeight>0?window.innerHeight:zr;return{left:Math.max(Ln,Math.min(e.x,t-Fr)),top:Math.max(Ln,Math.min(e.y,n-Ur))}}function $r({buttonRef:e,onCopy:t}){return u("button",{ref:e,type:"button",role:"menuitem",className:"ds-context-menu-item",onClick:t,children:[r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z"})}),r("span",{children:"Copy"})]})}function ot({menu:e,menuRef:t,onCopy:n}){let o=y(null);if(T(()=>{e&&o.current?.focus({preventScroll:!0})},[e]),!e)return null;let{left:i,top:s}=Br(e),d=r("div",{ref:t,className:"ds-context-menu",role:"menu","aria-label":"Selection actions",style:{left:i,top:s},onMouseDown:a=>a.preventDefault(),children:r($r,{buttonRef:o,onCopy:n})});return typeof Dt=="function"&&typeof document<"u"&&document.body?Dt(d,document.body):d}function On(e){return e?e.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]+/gu)||[]:[]}var Hn=1200;function rt(e,t){if(!e&&!t)return[];if(e===t)return[{type:"unchanged",text:e}];if(!e)return[{type:"added",text:t}];if(!t)return[{type:"removed",text:e}];let n=On(e),o=On(t),i=n.length,s=o.length;if(i>Hn||s>Hn)return[{type:"removed",text:e},{type:"added",text:t}];let d=s+1,a=new Uint32Array((i+1)*d);for(let f=1;f<=i;f++){let b=f*d,v=(f-1)*d,w=n[f-1];for(let S=1;S<=s;S++)if(w===o[S-1])a[b+S]=a[v+(S-1)]+1;else{let I=a[b+(S-1)],x=a[v+S];a[b+S]=I>x?I:x}}let l=[],c=i,p=s;for(;c>0||p>0;){let f=c*d,b=(c-1)*d;c>0&&p>0&&n[c-1]===o[p-1]?(l.push({type:"unchanged",text:n[c-1]}),c--,p--):p>0&&(c===0||a[f+(p-1)]>=a[b+p])?(l.push({type:"added",text:o[p-1]}),p--):c>0&&(p===0||a[f+(p-1)]<a[b+p])&&(l.push({type:"removed",text:n[c-1]}),c--)}l.reverse();let m=[];for(let f of l)m.length>0&&m[m.length-1].type===f.type?m[m.length-1].text+=f.text:m.push({...f});return m}function Gr({rawText:e,outputText:t,onContextMenu:n}){let o=N(()=>rt(e,t),[t,e]);return u("div",{className:"ds-history-text-card",children:[r("div",{className:"ds-pane-header",children:r("span",{className:"ds-pane-title",children:"Word Diff (Raw \u2192 Refined)"})}),r("div",{className:"ds-history-text-body","data-testid":"history-diff-view",onContextMenu:n,children:o.map((i,s)=>r("span",{className:i.type==="added"?"ds-diff-added":i.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:i.text},s))})]})}function Wr({entry:e,hasDistinctOutput:t,onContextMenu:n}){let o=e.kind==="refinement"?"Original Input":t?"Raw Transcript":"Transcript";return u(j,{children:[t?u("div",{className:"ds-history-text-card",children:[u("div",{className:"ds-pane-header",children:[r("span",{className:"ds-pane-title",children:"Refined Output"}),r("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Pt(e.outputText)})]}),r("div",{className:"ds-history-text-body",onContextMenu:n,children:e.outputText})]}):null,u("div",{className:"ds-history-text-card",children:[u("div",{className:"ds-pane-header",children:[r("span",{className:"ds-pane-title",children:o}),r("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:Pt(e.rawText)})]}),r("div",{className:"ds-history-text-body",onContextMenu:n,children:e.rawText})]})]})}function Yr({customPrompt:e,onContextMenu:t}){return u("div",{className:"ds-history-text-card",children:[r("div",{className:"ds-pane-header",children:r("span",{className:"ds-pane-title",children:"Custom Instructions"})}),r("div",{className:"ds-history-text-body",style:{fontSize:12,color:"var(--ds-text-muted)"},onContextMenu:t,children:e})]})}function jn({entry:e,hasDistinctOutput:t,showDiff:n,onStatusNotice:o}){let i=nt({onCopied:()=>o?.("Selected text copied to clipboard!"),onCopyFailed:()=>o?.("Failed to copy to clipboard.")});return u(j,{children:[e.customPrompt?r(Yr,{customPrompt:e.customPrompt,onContextMenu:i.handleContextMenu}):null,n&&t?r(Gr,{rawText:e.rawText,outputText:e.outputText,onContextMenu:i.handleContextMenu}):r(Wr,{entry:e,hasDistinctOutput:t,onContextMenu:i.handleContextMenu}),r(ot,{menu:i.menu,menuRef:i.menuRef,onCopy:()=>void i.handleCopySelection()})]})}function qr({entry:e,projectName:t,onOpenThread:n}){let o=tt(e.audioDurationMs),i=tt(e.processingDurationMs);return u(j,{children:[u("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"},children:[u("div",{className:"ds-history-meta-row",children:[r("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:et(e)}),r("span",{className:"ds-source-badge",children:Qe[e.source]??e.source}),t?r("span",{className:"ds-badge ds-badge-project",children:t}):null,r("span",{children:Nn(e.createdAt)})]}),e.threadId&&n?r("button",{type:"button",className:"ds-btn",style:{padding:"4px 9px",fontSize:11},onClick:()=>n(e.threadId),children:"Open thread"}):null]}),u("div",{className:"ds-history-meta-row",children:[e.sttProvider?u("span",{className:"ds-pill",children:["STT: ",At[e.sttProvider]??e.sttProvider,e.sttModel?` (${e.sttModel})`:""]}):null,e.llmProvider?u("span",{className:"ds-pill",children:["LLM: ",At[e.llmProvider]??e.llmProvider,e.llmModel?` (${e.llmModel})`:""]}):null,o?u("span",{className:"ds-pill",children:["Recorded: ",o]}):null,i?u("span",{className:"ds-pill",children:["Processed: ",i]}):null]})]})}function Kr({entry:e,primaryText:t,hasDistinctOutput:n,showDiff:o,copiedTarget:i,onToggleDiff:s,onCopyText:d,onLoadIntoStudio:a,onInsertIntoComposer:l,onToggleStar:c,onDelete:p}){return u("div",{className:"ds-history-actions-bar",children:[r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:()=>a(e),children:"Load into Studio"}),r("button",{type:"button",className:"ds-btn",onClick:()=>l(t),children:"Insert into Composer"}),r("button",{type:"button",className:"ds-btn",onClick:()=>d(t,"output"),children:i==="output"?"Copied":n?"Copy Output":"Copy"}),n?u(j,{children:[r("button",{type:"button",className:"ds-btn",onClick:()=>d(e.rawText,"raw"),children:i==="raw"?"Copied Raw":"Copy Raw"}),r("button",{type:"button",className:"ds-btn","aria-pressed":o,onClick:s,children:o?"View Clean":"View Diff"})]}):null,u("button",{type:"button",className:"ds-btn","aria-pressed":e.starred,onClick:()=>c(e),children:[r("span",{className:e.starred?"ds-star-active":void 0,children:e.starred?"\u2605":"\u2606"}),r("span",{children:e.starred?"Starred":"Star"})]}),r("button",{type:"button",className:"ds-btn ds-btn-danger",style:{marginLeft:"auto"},onClick:()=>p(e),children:"Delete"})]})}function Fn({entry:e,projectName:t,showDiff:n,onToggleDiff:o,onCopyText:i,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l,onOpenThread:c,onStatusNotice:p,copiedTarget:m}){let f=e.rawText!==e.outputText,b=e.outputText||e.rawText;return u("section",{className:"ds-history-detail-pane","aria-label":"Activity details",children:[u("div",{className:"ds-history-detail-header",children:[r(qr,{entry:e,projectName:t,onOpenThread:c}),r(Kr,{entry:e,primaryText:b,hasDistinctOutput:f,showDiff:n,copiedTarget:m,onToggleDiff:o,onCopyText:i,onLoadIntoStudio:s,onInsertIntoComposer:d,onToggleStar:a,onDelete:l})]}),e.refineNotice?u("div",{role:"status",style:{padding:"8px 12px",borderRadius:6,background:"rgba(234, 179, 8, 0.1)",border:"1px solid rgba(234, 179, 8, 0.3)",color:"#fde047",fontSize:12},children:["Cleanup fallback: ",e.refineNotice.message]}):null,r(jn,{entry:e,hasDistinctOutput:f,showDiff:n,onStatusNotice:p})]})}var kt=`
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
`,_e=`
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
${kt}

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
`;var Un=50,Zr=180;function Xr(e){let[t,n]=g(""),[o,i]=g(""),[s,d]=g("all"),[a,l]=g("all"),[c,p]=g(!1),[m,f]=g(e?"project":"all"),[b,v]=g("");T(()=>{f(e?"project":"all"),v("")},[e]),T(()=>{let x=setTimeout(()=>i(t.trim()),Zr);return()=>clearTimeout(x)},[t]);let w=e?m==="project"?e:null:b||null,S=!!(o||s!=="all"||a!=="all"||c||b),I=h(()=>{n(""),i(""),d("all"),l("all"),p(!1),v("")},[]);return{searchInput:t,setSearchInput:n,debouncedQuery:o,typeFilter:s,setTypeFilter:d,sourceFilter:a,setSourceFilter:l,starredOnly:c,setStarredOnly:p,scopeMode:m,setScopeMode:f,selectedProjectFilter:b,setSelectedProjectFilter:v,effectiveProjectId:w,hasActiveFilters:S,resetFilters:I}}function Jr(e){let[t,n]=g([]),o=h(()=>{e.current.call(mn).then(s=>{s&&Array.isArray(s.projects)&&n(s.projects)}).catch(()=>{})},[e]);T(()=>{o()},[o]);let i=N(()=>new Map(t.map(s=>[s.id,s.name])),[t]);return{projects:t,projectNameById:i,loadProjects:o}}function Qr(e,t,n,o,i){return h(async s=>{try{let d=await e.current.call(un,{id:s.id,starred:!s.starred});if(!d?.ok||!d.entry){i?.("Could not update star status.");return}t&&!d.entry.starred?(n(a=>a.filter(l=>l.id!==s.id)),o(a=>Math.max(0,a-1))):n(a=>a.map(l=>l.id===s.id?d.entry:l))}catch{i?.("Could not update star status.")}},[i,e,n,o,t])}function ei(e,t,n,o){return h(async i=>{try{let s=await e.current.call(pn,{id:i.id});if(!s?.ok||!s.deleted){o?.("Could not delete history entry.");return}t(d=>d.filter(a=>a.id!==i.id)),n(d=>Math.max(0,d-1)),o?.("History entry deleted.")}catch{o?.("Could not delete history entry.")}},[o,e,t,n])}function ti(e,t,n,o){let[i,s]=g(!1),d=h(async a=>{s(!0);try{let l=await e.current.call(Be,{projectId:t,includeStarred:a});if(!l?.ok){o?.("Could not clear history.");return}o?.(l.deletedCount===0?"No matching entries were cleared.":`Cleared ${l.deletedCount} history ${l.deletedCount===1?"entry":"entries"}.`),await n()}catch{o?.("Could not clear history.")}finally{s(!1)}},[t,o,n,e]);return{clearing:i,clearHistory:d}}function ni(e,t){let[n,o]=g([]),[i,s]=g(0),[d,a]=g(!1),[l,c]=g(!0),[p,m]=g(!0),[f,b]=g(!0),[v,w]=g(!1),[S,I]=g(null),x=y(0),P=h(async(E={})=>{let D=++x.current,A=E.append===!0;A?w(!0):b(!0),I(null);try{let _=await e.current.call(cn,{query:t.query||void 0,type:t.type,source:t.source,projectId:t.projectId,starredOnly:t.starredOnly,limit:E.limit??Un,offset:E.offset??0});if(x.current!==D)return;let z=Array.isArray(_?.entries)?_.entries:[];o(G=>A?[...G,...z]:z),s(typeof _?.total=="number"?_.total:z.length),a(!!_?.hasMore),c(_?.historyEnabled!==!1),m(_?.storageAvailable!==!1)}catch(_){if(x.current!==D)return;I(_ instanceof Error?_.message:"Could not load activity history.")}finally{x.current===D&&(b(!1),w(!1))}},[t.projectId,t.query,t.source,t.starredOnly,t.type,e]);return{entries:n,setEntries:o,total:i,setTotal:s,hasMore:d,historyEnabled:l,storageAvailable:p,loading:f,loadingMore:v,error:S,fetchEntries:P}}function oi({entriesRef:e,starredOnly:t,setEntries:n,setTotal:o,fetchEntries:i,loadProjects:s}){se(fn,d=>{let a=d&&typeof d=="object"?d:{},l=Math.max(Un,e.current.length);if(a.action==="deleted"&&typeof a.id=="string"){if(!e.current.some(c=>c.id===a.id))return;n(c=>c.filter(p=>p.id!==a.id)),o(c=>Math.max(0,c-1));return}if(a.action==="starred"&&typeof a.id=="string"&&typeof a.starred=="boolean"){let c=e.current.some(p=>p.id===a.id);t&&a.starred&&!c?i({offset:0,limit:l,append:!1}):c&&t&&!a.starred?(n(p=>p.filter(m=>m.id!==a.id)),o(p=>Math.max(0,p-1))):c&&n(p=>p.map(m=>m.id===a.id?{...m,starred:a.starred}:m));return}if(a.action==="settingsChanged"){i({offset:0,limit:l,append:!1});return}i({offset:0,limit:l,append:!1}),(!a.action||a.action==="recorded"||a.action==="cleared"||a.action==="pruned")&&s()})}function Vn({rpc:e,projectId:t,onStatusNotice:n}){let o=y(e);o.current=e;let i=Xr(t),{projects:s,projectNameById:d,loadProjects:a}=Jr(o),[l,c]=g(null),p=ni(o,{query:i.debouncedQuery,type:i.typeFilter,source:i.sourceFilter,projectId:i.effectiveProjectId,starredOnly:i.starredOnly}),m=y(p.entries);m.current=p.entries;let f=h(()=>p.fetchEntries({offset:0,append:!1}),[p.fetchEntries]);T(()=>{f()},[f]),oi({entriesRef:m,starredOnly:i.starredOnly,setEntries:p.setEntries,setTotal:p.setTotal,fetchEntries:p.fetchEntries,loadProjects:a});let b=Qr(o,i.starredOnly,p.setEntries,p.setTotal,n),v=ei(o,p.setEntries,p.setTotal,n),{clearing:w,clearHistory:S}=ti(o,i.effectiveProjectId,f,n),I=N(()=>p.entries.length===0?null:p.entries.find(x=>x.id===l)??p.entries[0],[p.entries,l]);return{...i,...p,clearing:w,toggleStar:b,deleteEntry:v,clearHistory:S,projects:s,projectNameById:d,selectedEntry:I,setSelectedId:c}}var ri=`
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

${kt}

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
`;function ii({projectId:e,scopeMode:t,onScopeModeChange:n,selectedProjectFilter:o,onSelectedProjectFilterChange:i,projects:s}){return e?u("div",{className:"ds-segmented",role:"group","aria-label":"Project scope",children:[r("button",{type:"button",className:`ds-segmented-btn ${t==="project"?"active":""}`,"aria-pressed":t==="project",onClick:()=>n("project"),children:"This project"}),r("button",{type:"button",className:`ds-segmented-btn ${t==="all"?"active":""}`,"aria-pressed":t==="all",onClick:()=>n("all"),children:"All activity"})]}):s.length===0?null:u("select",{className:"ds-select",style:{width:"auto",minWidth:130},"aria-label":"Filter by project",value:o,onChange:d=>i(d.target.value),children:[r("option",{value:"",children:"All projects"}),s.map(d=>r("option",{value:d.id,children:d.name},d.id))]})}function si({search:e,onSearchChange:t,typeFilter:n,onTypeFilterChange:o,sourceFilter:i,onSourceFilterChange:s,starredOnly:d,onStarredToggle:a,projectId:l,scopeMode:c,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,effectiveProjectId:b,projects:v,total:w,onRequestClear:S}){let I=b?"Clear project history":"Clear all";return u("div",{className:"ds-history-toolbar",children:[u("div",{className:"ds-history-search-wrap",children:[r("input",{type:"search",className:"ds-history-search","aria-label":"Search history",placeholder:"Search dictations & refinements\u2026",value:e,onChange:x=>t(x.target.value)}),e?r("button",{type:"button",className:"ds-history-search-clear","aria-label":"Clear search",onClick:()=>t(""),children:"\xD7"}):null]}),r("div",{className:"ds-segmented",role:"group","aria-label":"Activity type filter",children:[{id:"all",label:"All"},{id:"dictation",label:"Dictations"},{id:"refinement",label:"Refinements"}].map(x=>r("button",{type:"button",className:`ds-segmented-btn ${n===x.id?"active":""}`,"aria-pressed":n===x.id,onClick:()=>o(x.id),children:x.label},x.id))}),u("select",{className:"ds-select",style:{width:"auto",minWidth:120},"aria-label":"Filter by source",value:i,onChange:x=>s(x.target.value),children:[r("option",{value:"all",children:"All sources"}),r("option",{value:"composer",children:"Composer"}),r("option",{value:"home",children:"Home"}),r("option",{value:"studio",children:"Draft Studio"})]}),r(ii,{projectId:l,scopeMode:c,onScopeModeChange:p,selectedProjectFilter:m,onSelectedProjectFilterChange:f,projects:v}),u("button",{type:"button",className:`ds-btn ${d?"ds-btn-primary":""}`,"aria-pressed":d,onClick:a,children:[r("span",{children:d?"\u2605":"\u2606"}),r("span",{children:"Starred"})]}),u("div",{style:{marginLeft:"auto",display:"flex",alignItems:"center",gap:8},children:[r("span",{style:{fontSize:11,color:"var(--ds-text-subtle)"},children:w===1?"1 entry":`${w} entries`}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:w===0,onClick:S,children:I})]})]})}function ai({onOpenSettings:e}){return u("div",{className:"ds-history-banner",role:"status",children:[r("span",{children:"History recording is paused. New dictations and refinements will not be saved."}),r("button",{type:"button",className:"ds-btn",style:{padding:"3px 9px",fontSize:11},onClick:e,children:"Open Settings"})]})}function di({heading:e,includeStarred:t,clearing:n,onIncludeStarredChange:o,onCancel:i,onConfirm:s}){return u("div",{className:"ds-history-confirm-bar",role:"alertdialog","aria-label":"Confirm clear history",children:[u("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[r("strong",{children:e}),u("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[r("input",{type:"checkbox",checked:t,onChange:d=>o(d.target.checked)}),r("span",{children:"Also delete starred entries"})]})]}),u("div",{style:{display:"flex",gap:6},children:[r("button",{type:"button",className:"ds-btn",disabled:n,onClick:i,children:"Cancel"}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:n,onClick:s,children:n?"Clearing\u2026":"Confirm Clear"})]})]})}function li({storageAvailable:e,error:t,loading:n,hasActiveFilters:o,onRetry:i,onResetFilters:s}){return e?t?r("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",role:"alert",children:[r("div",{style:{fontSize:14,fontWeight:600},children:"Could not load history"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:t}),r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:i,children:"Retry"})]})}):n?r("div",{className:"ds-empty-state",children:r("span",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Loading activity history\u2026"})}):r("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[r("div",{style:{fontSize:14,fontWeight:600},children:o?"No matching history entries":"No activity recorded yet"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:o?"Try clearing your search or adjusting filters to see more entries.":"Dictate from any composer or Draft Studio \u2014 or refine text in Studio \u2014 and it will appear here automatically."}),o?r("button",{type:"button",className:"ds-btn",onClick:s,children:"Reset filters"}):null]})}):r("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[r("div",{style:{fontSize:14,fontWeight:600},children:"History storage is unavailable"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Draft Studio needs host database storage to save and browse dictation history."})]})})}function ci({entry:e,isSelected:t,projectName:n,onSelect:o}){let i=(e.outputText||e.rawText).trim();return u("button",{type:"button",className:`ds-history-row ${t?"selected":""}`,"aria-current":t?"true":void 0,onClick:o,children:[u("div",{className:"ds-history-row-top",children:[u("div",{className:"ds-history-row-badges",children:[r("span",{className:`ds-kind-badge ds-kind-${e.kind}`,children:et(e)}),r("span",{className:"ds-source-badge",children:Qe[e.source]??e.source})]}),e.starred?r("span",{className:"ds-star-active","aria-label":"Starred",children:"\u2605"}):null]}),r("div",{className:"ds-history-snippet",children:i}),u("div",{className:"ds-history-row-meta",children:[r("span",{children:Mn(e.createdAt)}),n?r("span",{children:n}):null]})]})}function ui({entries:e,selectedId:t,projectNameById:n,scopeMode:o,hasMore:i,loadingMore:s,onSelect:d,onLoadMore:a}){let l=N(()=>_n(e),[e]);return u("aside",{className:"ds-history-list-pane","aria-label":"Activity history list",children:[l.map(c=>u("div",{children:[r("div",{className:"ds-history-group-header",children:c.label}),c.entries.map(p=>{let m=o==="all"&&p.projectId?n.get(p.projectId)??p.projectId:null;return r(ci,{entry:p,isSelected:t===p.id,projectName:m,onSelect:()=>d(p.id)},p.id)})]},c.label)),i?r("div",{style:{padding:12,textAlign:"center"},children:r("button",{type:"button",className:"ds-btn",disabled:s,onClick:a,children:s?"Loading\u2026":"Load more"})}):null]})}function zn({rpc:e,projectId:t,onLoadIntoStudio:n,onInsertIntoComposer:o,onOpenSettings:i,onStatusNotice:s}){let d=qe(),a=Vn({rpc:e,projectId:t,onStatusNotice:s}),l=a.selectedEntry?.id??null,[c,p]=g(null),[m,f]=g(null),b=y(null),[v,w]=g(!1),[S,I]=g(!1),x=l!==null&&c===l,P=l!==null&&m?.entryId===l?m.target:null;T(()=>()=>{b.current&&clearTimeout(b.current)},[]);let E=M=>{p(null),f(null),a.setSelectedId(M)},D=async(M,B)=>{let $=a.selectedEntry?.id??null;if(!await ae(M)){s?.("Failed to copy to clipboard.");return}$&&(f({entryId:$,target:B}),b.current&&clearTimeout(b.current),b.current=setTimeout(()=>f(C=>C?.entryId===$&&C.target===B?null:C),2e3)),s?.(B==="raw"?"Raw text copied to clipboard.":"Text copied to clipboard.")},A=async()=>{let M=S;w(!1),I(!1),await a.clearHistory(M)},_=!a.storageAvailable||!!a.error||a.loading||a.entries.length===0,z=a.selectedEntry?.projectId?a.projectNameById.get(a.selectedEntry.projectId)??a.selectedEntry.projectId:null,G=a.effectiveProjectId?t&&a.scopeMode==="project"?"Clear history for this project?":`Clear history for ${a.projectNameById.get(a.effectiveProjectId)??a.effectiveProjectId}?`:"Clear all activity history?";return u("div",{className:"ds-history-shell","data-testid":"ds-history-view",children:[r("style",{children:ri}),a.historyEnabled?null:r(ai,{onOpenSettings:i}),r(si,{search:a.searchInput,onSearchChange:a.setSearchInput,typeFilter:a.typeFilter,onTypeFilterChange:a.setTypeFilter,sourceFilter:a.sourceFilter,onSourceFilterChange:a.setSourceFilter,starredOnly:a.starredOnly,onStarredToggle:()=>a.setStarredOnly(M=>!M),projectId:t,scopeMode:a.scopeMode,onScopeModeChange:a.setScopeMode,selectedProjectFilter:a.selectedProjectFilter,onSelectedProjectFilterChange:a.setSelectedProjectFilter,effectiveProjectId:a.effectiveProjectId,projects:a.projects,total:a.total,onRequestClear:()=>{I(!1),w(!0)}}),v?r(di,{heading:G,includeStarred:S,clearing:a.clearing,onIncludeStarredChange:I,onCancel:()=>w(!1),onConfirm:()=>void A()}):null,_?r(li,{storageAvailable:a.storageAvailable,error:a.error,loading:a.loading,hasActiveFilters:a.hasActiveFilters,onRetry:()=>void a.fetchEntries(),onResetFilters:a.resetFilters}):u("div",{className:"ds-history-split",children:[r(ui,{entries:a.entries,selectedId:a.selectedEntry?.id??null,projectNameById:a.projectNameById,scopeMode:a.scopeMode,hasMore:a.hasMore,loadingMore:a.loadingMore,onSelect:E,onLoadMore:()=>void a.fetchEntries({offset:a.entries.length,append:!0})}),a.selectedEntry?r(Fn,{entry:a.selectedEntry,projectName:z,showDiff:x,onToggleDiff:()=>p(M=>l!==null&&M!==l?l:null),onCopyText:(M,B)=>void D(M,B),onLoadIntoStudio:n,onInsertIntoComposer:o,onToggleStar:M=>void a.toggleStar(M),onDelete:M=>void a.deleteEntry(M),onOpenThread:typeof d?.toThread=="function"?M=>d.toThread(M):void 0,onStatusNotice:s,copiedTarget:P}):null]})]})}var Bn="zcc:draft-studio:studio-draft:v1";function Mt(e){return e?`${Bn}:project:${e}`:Bn}var Q=[{id:"standard",label:"Standard",desc:"Fix grammar & clarity while keeping your natural tone and length."},{id:"grammar",label:"Grammar only",desc:"Fix only grammar, spelling, and punctuation without rewording or changing tone."},{id:"casual",label:"Casual",desc:"Relaxed, everyday phrasing \u2014 natural without sounding stiff."},{id:"conversational",label:"Conversational",desc:"Warm, natural, and easy to read \u2014 like speaking clearly."},{id:"formal",label:"Professional",desc:"Polished, respectful phrasing for emails, PRs, or stakeholders."},{id:"technical",label:"Technical",desc:"Precise, unambiguous engineering phrasing without fluff."}],R={improve:"improve",executive:"executive",spec:"spec",custom:"custom",translate:"translate"},Le=new Set(Object.values(R)),Ee=[{id:R.improve,title:"Improve writing",icon:"\u2728",desc:"Fix grammar, phrasing & punctuation without extending length.",tone:"standard"},{id:R.executive,title:"Summarize",icon:"\u26A1",desc:"Condense into punchy bullet points.",instruction:"Summarize the core request into crisp, high-level executive bullet points.",tone:"formal"},{id:R.spec,title:"Create a technical spec",icon:"\u{1F4D0}",desc:"Format with Goals, Context, Steps.",instruction:"Transform into a structured technical spec with ## Goal, ## Architecture, and ## Implementation Steps.",tone:"technical"}];function Nt(e,t){switch(e){case R.improve:return t?"Improving...":"Improve text";case R.executive:return t?"Summarizing...":"Summarize";case R.spec:return t?"Creating spec...":"Create spec";case R.custom:return t?"Running...":"Run instructions";case R.translate:return t?"Translating...":"Translate";default:return t?"Transforming...":"Transform text"}}function _t(e,t,n){switch(e){case R.improve:return`\u2B07 Improve writing \xB7 ${t}`;case R.translate:return`\u2B07 Translate \xB7 ${de(n)?.label??n}`;case R.custom:return"\u2B07 Custom instructions";default:return`\u2B07 ${Ee.find(o=>o.id===e)?.title??"Refine pipeline"}`}}var $n={system:"Host STT",openai:"OpenAI","google-gemini":"Google Gemini","local-whisper":"Local Whisper"};function ee(e){return e==="openai"||e==="google-gemini"}var Lt=[{id:"google-gemini",label:"Google Gemini"},{id:"local-whisper",label:"Local Whisper (on this device)"},{id:"openai",label:"OpenAI (Whisper)"},{id:"system",label:"System (Zana Voice)"}],Gn=[{id:"assistant",displayName:"Zana Assistant",models:[{id:"assistant",key:"assistant",label:"Default Assistant (Host Agent)",providerId:"assistant"}]}],Ot=[1500,3e3];var st="::";function Oe(e,t){return`${e}${st}${t}`}function Ht(e){let t=e.trim(),n=t?t.split(/\s+/).length:0;return`${n} ${n===1?"word":"words"}`}function jt(e){let t=Math.floor(e/60),n=Math.floor(e%60);return`${t}:${String(n).padStart(2,"0")}`}var it={inputText:"",outputText:"",historyEntryId:null,resultHistoryEntryId:null,selectedProviderId:"assistant",selectedModelId:"assistant",userManuallySelected:!1,sttProvider:"system",sttModel:"",selectedPresetId:R.improve,selectedToneId:"standard",targetLanguage:ve,customPrompt:""};function Wn(e){return typeof e=="string"&&e.trim()?e.trim():null}function pi(e){let t=R.improve,n="standard";return e.selectedPresetId==="polish"?t=R.improve:e.selectedPresetId==="chat"?(t=R.improve,n="conversational"):typeof e.selectedPresetId=="string"&&Le.has(e.selectedPresetId)&&(t=e.selectedPresetId),typeof e.selectedToneId=="string"&&Q.some(o=>o.id===e.selectedToneId)&&(n=e.selectedToneId),{selectedPresetId:t,selectedToneId:n}}function Yn(e){if(!e)return it;let t=JSON.parse(e);if(!t||typeof t!="object"||Array.isArray(t))return it;let n=t,o=typeof n.inputText=="string"?n.inputText:"",i=typeof n.outputText=="string"?n.outputText:"",s=Wn(n.historyEntryId),d=o.trim()?s:null,a=i.trim()?n.resultHistoryEntryId!==void 0?Wn(n.resultHistoryEntryId):s:null,{selectedPresetId:l,selectedToneId:c}=pi(n);return{inputText:o,outputText:i,historyEntryId:d,resultHistoryEntryId:a,selectedProviderId:typeof n.selectedProviderId=="string"&&n.selectedProviderId||"assistant",selectedModelId:typeof n.selectedModelId=="string"&&n.selectedModelId||"assistant",userManuallySelected:n.userManuallySelected===!0,sttProvider:typeof n.sttProvider=="string"&&n.sttProvider||"system",sttModel:typeof n.sttModel=="string"?n.sttModel:"",selectedPresetId:l,selectedToneId:c,targetLanguage:de(n.targetLanguage)?.code??ve,customPrompt:typeof n.customPrompt=="string"?n.customPrompt:""}}function mi(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Zm7 13 1.1 2.9L23 19l-2.9 1.1L19 23l-1.1-2.9L15 19l2.9-1.1L19 15Z"})})}function at(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"})})}function qn(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("rect",{x:"6",y:"6",width:"12",height:"12",rx:"2"})})}function fi(){return r("svg",{viewBox:"0 0 24 24","aria-hidden":"true",children:r("path",{d:"M19 11h-2a5 5 0 0 1-.82 2.75l1.46 1.46A6.96 6.96 0 0 0 19 11Zm-4 .17V5a3 3 0 0 0-5.88-.82L15 10.06v1.11ZM4.27 3 3 4.27l6 6V11a3 3 0 0 0 4.44 2.63l1.64 1.64A4.96 4.96 0 0 1 12 16a5 5 0 0 1-5-5H5a7 7 0 0 0 6 6.92V21h2v-3.08a6.9 6.9 0 0 0 3.44-1.3l3.29 3.29L21 18.64 4.27 3Z"})})}function Kn({showProjectBadge:e}){return u(j,{children:[u("span",{className:"ds-header-title",children:[r("span",{className:"ds-header-title-mark","aria-hidden":"true",children:r(mi,{})}),r("span",{children:"Draft Studio"})]}),e?r("span",{className:"ds-badge ds-badge-project",children:"Project"}):null]})}function gi({settingsOpen:e,activeTab:t,onSelectTab:n}){let o=i=>!e&&t===i;return u("nav",{className:"ds-header-nav",role:"tablist","aria-label":"Draft Studio views",children:[r("button",{type:"button",role:"tab","aria-selected":o("studio"),className:`ds-header-tab ${o("studio")?"active":""}`,onClick:()=>n("studio"),children:"Studio"}),r("button",{type:"button",role:"tab","aria-selected":o("history"),className:`ds-header-tab ${o("history")?"active":""}`,onClick:()=>n("history"),children:"History"})]})}function Zn({projectId:e,settingsOpen:t,activeTab:n,headerActions:o,onSelectTab:i,onToggleSettings:s}){return u("header",{className:"ds-header",children:[u("div",{className:"ds-header-left",children:[r(Kn,{showProjectBadge:!!e}),r("span",{className:"ds-header-divider","aria-hidden":"true"}),r(gi,{settingsOpen:t,activeTab:n,onSelectTab:i})]}),u("div",{className:"ds-header-actions",children:[r("button",{type:"button",className:"ds-btn ds-btn-ghost","aria-pressed":t,onClick:s,children:"Settings"}),o]})]})}function Xn({onCancel:e,onConfirm:t}){return u("div",{className:"ds-overwrite-banner",role:"alertdialog","aria-label":"Confirm overwrite studio draft",children:[r("span",{children:"Replace your current Studio draft with this history entry?"}),u("div",{className:"ds-overwrite-actions",children:[r("button",{type:"button",className:"ds-btn",onClick:e,children:"Cancel"}),r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:t,children:"Replace Draft"})]})]})}function Jn({pluginId:e,headerActions:t,reenablingProjectTab:n,reenableError:o,onReenable:i}){return u("div",{className:"ds-container",children:[r("style",{children:_e}),u("header",{className:"ds-header",children:[r("div",{className:"ds-header-left",children:r(Kn,{showProjectBadge:!0})}),t?r("div",{className:"ds-header-actions",children:t}):null]}),r("div",{className:"ds-empty-state","data-testid":"ds-project-hidden-notice",children:u("div",{className:"ds-empty-card",children:[r("div",{className:"ds-empty-icon",children:r(fi,{})}),r("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is hidden in projects"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)",lineHeight:1.45},children:"You disabled the project tab in Draft Studio plugin settings. Re-enable it anytime to use project-scoped drafts here."}),o?r("div",{role:"alert",style:{fontSize:11,color:"var(--ds-danger)"},children:o}):null,e?r("button",{type:"button",className:"ds-btn ds-btn-primary",disabled:n,onClick:i,children:n?"Enabling\u2026":"Enable Draft Studio in Projects"}):null]})})]})}function bi(e,t){return e==="system"?"Uses host Zana voice transcription without an API key.":e==="local-whisper"?"Transcribes on this device. Manage runtime and models in Settings.":t?`Using direct ${e==="openai"?"OpenAI Whisper":"Google Gemini"}.`:"Requires an API key in Zana Settings."}function vi({sttProvider:e,sttModel:t,sttKeyConfigured:n,visibleSttOptions:o,isCurrentSttAvailable:i,isStarting:s,isRecording:d,isTranscribing:a,recordingSeconds:l,audioLevel:c,onToggleDictation:p,onSttProviderChange:m,onSttModelChange:f}){let b=$n[e]??e,v=a?"Transcribing\u2026":s?"Starting\u2026":d?jt(l):b;return u("div",{className:"ds-ins-section",children:[u("div",{className:"ds-ins-label-row",children:[r("span",{className:"ds-ins-label",children:"Voice dictation"}),r("span",{className:"ds-ins-substatus",children:v})]}),u("div",{className:"ds-voice-card",children:[u("button",{type:"button",className:`ds-mic-trigger ${d?"live":""}`,onClick:p,disabled:a||s,"aria-label":a?"Transcribing audio":s?"Starting dictation":d?"Stop dictation":"Start dictation",title:a?"Transcribing...":s?"Starting...":d?"Stop dictation":`Dictate (${b})`,children:[a||s?r("span",{className:"ds-spin","aria-hidden":"true",children:"\u25CC"}):d?r(qn,{}):r(at,{}),r("span",{children:a?"Transcribing\u2026":s?"Starting\u2026":d?"Stop dictation":"Start dictation"})]}),d?u("div",{className:"ds-recline","aria-live":"polite",children:[r("span",{children:jt(l)}),r("div",{className:"ds-meter-bar",children:r("div",{className:"ds-meter-fill",style:{width:`${Math.min(100,(c??.1)*100)}%`}})}),u("span",{children:["Listening \u2014 ",b]})]}):a?r("div",{className:"ds-transcribing-line","aria-live":"polite",children:u("span",{children:["Transcribing audio with ",b,"..."]})}):null,u("div",{className:"ds-field-group",children:[r("label",{htmlFor:"ds-stt-provider-select",className:"ds-field-label",children:"Speech Provider"}),u("select",{id:"ds-stt-provider-select",className:"ds-select","aria-label":"Speech-to-text provider",value:i?e:"",onChange:S=>m(S.target.value),disabled:s||d||a,children:[i?null:r("option",{value:"",disabled:!0,hidden:!0,children:`${b} (Not configured)`}),o.map(S=>r("option",{value:S.id,children:S.label},S.id))]})]}),ee(e)&&i?u("div",{className:"ds-field-group",children:[r("label",{htmlFor:"ds-stt-model-input",className:"ds-field-label",children:"Speech Model (Optional)"}),r("input",{id:"ds-stt-model-input",className:"ds-select","aria-label":"Speech-to-text model",placeholder:"Provider default",value:t,onChange:S=>f(S.target.value),disabled:s||d||a})]}):null,r("div",{className:"ds-popover-hint",children:bi(e,n)})]})]})}function hi({selectedPresetId:e,isRefining:t,onSelectPreset:n}){return u("div",{className:"ds-ins-section",children:[r("span",{className:"ds-ins-label",id:"ds-transform-label",children:"Transform"}),u("div",{className:"ds-preset-list",role:"radiogroup","aria-labelledby":"ds-transform-label",children:[Ee.map(o=>u("button",{type:"button",role:"radio","aria-checked":e===o.id,className:`ds-preset-card${e===o.id?" active":""}`,onClick:()=>n(o.id),disabled:t,children:[r("span",{className:"ds-preset-icon","aria-hidden":"true",children:o.icon}),u("span",{children:[r("div",{className:"ds-preset-title",children:o.title}),r("div",{className:"ds-preset-desc",children:o.desc})]})]},o.id)),u("button",{type:"button",role:"radio","aria-checked":e===R.translate,className:`ds-preset-card${e===R.translate?" active":""}`,onClick:()=>n(R.translate),disabled:t,children:[r("span",{className:"ds-preset-icon","aria-hidden":"true",children:"\u{1F310}"}),u("span",{children:[r("div",{className:"ds-preset-title",children:"Translate"}),r("div",{className:"ds-preset-desc",children:"Translate draft into another language."})]})]}),u("button",{type:"button",role:"radio","aria-checked":e===R.custom,className:`ds-preset-card${e===R.custom?" active":""}`,onClick:()=>n(R.custom),disabled:t,children:[r("span",{className:"ds-preset-icon","aria-hidden":"true",children:"\u2318"}),u("span",{children:[r("div",{className:"ds-preset-title",children:"Custom instructions"}),r("div",{className:"ds-preset-desc",children:"Describe any rewrite rule."})]})]})]})]})}function yi({selectedPresetId:e,selectedToneId:t,targetLanguage:n,customPrompt:o,customPromptInputRef:i,isRefining:s,onSelectTone:d,onTargetLanguageChange:a,onCustomPromptChange:l}){return e===R.improve?u("div",{className:"ds-ins-section",children:[r("span",{className:"ds-ins-label",id:"ds-tone-label",children:"Tone"}),r("div",{className:"ds-tone-grid",role:"radiogroup","aria-labelledby":"ds-tone-label",children:Q.map(c=>r("button",{type:"button",role:"radio","aria-checked":t===c.id,className:`ds-tone-chip${t===c.id?" active":""}`,onClick:()=>d(c.id),disabled:s,title:c.desc,children:c.label},c.id))})]}):e===R.translate?u("div",{className:"ds-ins-section",children:[r("label",{htmlFor:"ds-translate-lang-select",className:"ds-ins-label",children:"Target language"}),r("select",{id:"ds-translate-lang-select",className:"ds-select","aria-label":"Target language",value:n,onChange:c=>a(c.target.value),disabled:s,children:Et.map(c=>r("option",{value:c.code,children:c.label},c.code))})]}):e===R.custom?u("div",{className:"ds-ins-section",children:[r("label",{htmlFor:"ds-custom-prompt-input",className:"ds-ins-label",children:"Instructions"}),r("textarea",{id:"ds-custom-prompt-input",ref:i,rows:3,className:"ds-custom-prompt-input","aria-label":"Custom instructions",placeholder:"Describe how to transform this draft...",value:o,onChange:c=>l(c.target.value),disabled:s})]}):null}function xi({providerOptions:e,selectedGroupedModelValue:t,hasAnyModels:n,isRefining:o,isLoadingModels:i,lastUsedModel:s,autoCleanupEnabled:d,activeModelSummary:a,onModelChange:l,onRefreshModels:c,onToggleAutoCleanup:p}){return u("div",{className:"ds-ins-section",children:[r("label",{htmlFor:"ds-model-select",className:"ds-ins-label",children:"Model"}),u("div",{className:"ds-model-row",title:s?`Last refined: ${s}`:void 0,children:[r("select",{id:"ds-model-select",className:"ds-select","aria-label":"Refinement model",value:t,onChange:m=>l(m.target.value),disabled:o||!n,children:n?e.filter(m=>m.models.length>0).map(m=>r("optgroup",{label:`${m.displayName}${m.isComposerMatch?" \u2605":""}`,children:m.models.map(f=>u("option",{value:Oe(m.id,f.key||f.id),children:[f.label,f.isComposerMatch?" \u2605":""]},Oe(m.id,f.key||f.id)))},m.id)):r("option",{value:"",children:"No models available"})}),r("button",{type:"button",className:"ds-refresh-btn",onClick:c,disabled:i||o,"aria-label":"Refresh models",title:i?"Refreshing models...":"Refresh models",children:i?"\u2026":"\u21BB"})]}),u("label",{className:"ds-autoclean-toggle",children:[r("input",{type:"checkbox","aria-label":"Auto-cleanup mic dictations",checked:d,onChange:m=>p(m.target.checked)}),r("span",{children:d&&a?`Auto-cleanup mic dictations (${a})`:"Auto-cleanup mic dictations"})]})]})}function Qn(e){return u("aside",{className:"ds-inspector","aria-label":"Studio Controls",children:[u("div",{className:"ds-inspector-scroll",children:[r(vi,{sttProvider:e.sttProvider,sttModel:e.sttModel,sttKeyConfigured:e.sttKeyConfigured,visibleSttOptions:e.visibleSttOptions,isCurrentSttAvailable:e.isCurrentSttAvailable,isStarting:e.isStarting,isRecording:e.isRecording,isTranscribing:e.isTranscribing,recordingSeconds:e.recordingSeconds,audioLevel:e.audioLevel,onToggleDictation:e.onToggleDictation,onSttProviderChange:e.onSttProviderChange,onSttModelChange:e.onSttModelChange}),r(hi,{selectedPresetId:e.selectedPresetId,isRefining:e.isRefining,onSelectPreset:e.onSelectPreset}),r(yi,{selectedPresetId:e.selectedPresetId,selectedToneId:e.selectedToneId,targetLanguage:e.targetLanguage,customPrompt:e.customPrompt,customPromptInputRef:e.customPromptInputRef,isRefining:e.isRefining,onSelectTone:e.onSelectTone,onTargetLanguageChange:e.onTargetLanguageChange,onCustomPromptChange:e.onCustomPromptChange}),r(xi,{providerOptions:e.providerOptions,selectedGroupedModelValue:e.selectedGroupedModelValue,hasAnyModels:e.hasAnyModels,isRefining:e.isRefining,isLoadingModels:e.isLoadingModels,lastUsedModel:e.lastUsedModel,autoCleanupEnabled:e.autoCleanupEnabled,activeModelSummary:e.activeModelSummary,onModelChange:e.onModelChange,onRefreshModels:e.onRefreshModels,onToggleAutoCleanup:e.onToggleAutoCleanup})]}),u("div",{className:"ds-inspector-foot",children:[u("button",{type:"button",className:`ds-btn ds-btn-primary ds-run-btn${e.isRefining?" is-loading":""}`,onClick:e.onRefine,disabled:!e.canRefine,"aria-busy":e.isRefining||void 0,title:e.selectedPresetId===R.translate?"Translate draft into the selected language":"Transform draft (Ctrl+Enter)",children:[e.isRefining?r("span",{className:"ds-run-spinner","aria-hidden":"true"}):null,r("span",{children:Nt(e.selectedPresetId,e.isRefining)}),e.isRefining?null:r("kbd",{className:"ds-kbd",children:"Ctrl \u21B5"})]}),r("button",{type:"button",className:"ds-btn ds-btn-insert",onClick:e.onInsertIntoComposer,disabled:!e.hasInputOrOutput,title:"Append current text directly into Zana Composer",children:e.hasOutput?"Insert result into composer":"Insert draft into composer"})]})]})}function eo({dictationError:e,showMissingKeyBanner:t,modelErrorMessage:n,sttProvider:o,onSwitchToSystemStt:i}){return!e&&!t&&!n?null:u("div",{className:"ds-banner-stack",children:[e?u("div",{className:"ds-banner ds-banner-error",role:"alert",children:[r("span",{children:e}),ee(o)?r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:i,children:"Switch to System (Zana Voice)"}):null]}):null,t?u("div",{className:"ds-banner ds-banner-warn",role:"status",children:[u("span",{children:["API key required for direct ",o==="openai"?"OpenAI Whisper":"Google Gemini"," speech-to-text. Add it in Zana Settings or switch to Zana Voice."]}),r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:i,children:"Switch to System (Zana Voice)"})]}):null,n?r("div",{className:"ds-banner ds-banner-warn",role:"status",children:r("span",{children:n})}):null]})}function Ft({insertNotice:e,statusNotice:t,idleText:n="Ready",className:o="ds-panel-foot"}){return u("footer",{className:o,children:[r("span",{className:"ds-foot-status",children:e?r("span",{className:"ds-notice-success",role:"status",children:e}):t?r("span",{className:"ds-notice",role:"status",children:t}):n}),r("span",{className:"ds-foot-hint",children:"Right-click selection to copy"})]})}function to({inputText:e,isCopiedInput:t,textareaRef:n,onChange:o,onPaste:i,onCopy:s,onClear:d,onContextMenu:a}){let l=N(()=>Ht(e),[e]);return u("section",{className:"ds-panel ds-panel-draft","aria-labelledby":"ds-draft-heading",children:[u("div",{className:"ds-panel-head",children:[u("div",{className:"ds-panel-title-group",children:[r("span",{className:"ds-panel-dot","aria-hidden":"true"}),r("h2",{id:"ds-draft-heading",className:"ds-pane-title",children:"Draft"}),r("span",{className:"ds-word-pill",children:l})]}),u("div",{className:"ds-pane-actions",children:[r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:i,title:"Paste from clipboard into draft","aria-label":"Paste into input draft",children:"Paste"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Copy draft","aria-label":"Copy raw input",children:t?"Copied":"Copy"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Clear draft","aria-label":"Clear draft",children:"Clear"})]})]}),r("textarea",{ref:n,className:"ds-textarea ds-draft-textarea",placeholder:"Type, paste, or dictate from the panel on the right...",value:e,onChange:c=>o(c.target.value),onContextMenu:a,"aria-label":"Raw Input Text"})]})}function Si({diffTokens:e,onContextMenu:t}){return r("div",{className:"ds-output-view","aria-label":"Refined output diff",onContextMenu:t,children:e.map((n,o)=>r("span",{className:n.type==="added"?"ds-diff-added":n.type==="removed"?"ds-diff-removed":"ds-diff-unchanged",children:n.text},o))})}function wi({outputText:e,wordCount:t,showDiff:n,isCopiedOutput:o,onSetShowDiff:i,onReplaceInput:s,onCopy:d,onClear:a}){return u("div",{className:"ds-panel-head",children:[u("div",{className:"ds-panel-title-group",children:[r("span",{className:"ds-panel-dot","aria-hidden":"true"}),r("h2",{id:"ds-result-heading",className:"ds-pane-title",children:"Result"}),r("span",{className:"ds-word-pill",children:t})]}),u("div",{className:"ds-pane-actions",children:[u("span",{className:"ds-seg",role:"group","aria-label":"Result view",children:[r("button",{type:"button","aria-pressed":!n,onClick:()=>i(!1),children:"Clean"}),r("button",{type:"button","aria-pressed":n,disabled:!e,onClick:()=>i(!0),children:"Changes"})]}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:s,disabled:!e,title:"Move result into draft for another pass",children:"Use as draft"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:d,disabled:!e,title:"Copy result","aria-label":"Copy refined output",children:o?"Copied":"Copy"}),e?r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:a,title:"Clear result","aria-label":"Clear result",children:"Clear"}):null]})]})}function Ii({outputText:e,showDiff:t,diffTokens:n,onChange:o,onContextMenu:i}){return t&&e?r(Si,{diffTokens:n,onContextMenu:i}):r("textarea",{className:"ds-textarea ds-result-textarea",placeholder:"Your improved, structured, or translated text will appear here...",value:e,onChange:s=>o(s.target.value),onContextMenu:i,"aria-label":"Refined output"})}function no(e){let t=N(()=>Ht(e.outputText),[e.outputText]);return u("section",{className:"ds-panel ds-panel-result","aria-labelledby":"ds-result-heading",children:[r(wi,{outputText:e.outputText,wordCount:t,showDiff:e.showDiff,isCopiedOutput:e.isCopiedOutput,onSetShowDiff:e.onSetShowDiff,onReplaceInput:e.onReplaceInput,onCopy:e.onCopy,onClear:e.onClear}),r(Ii,{outputText:e.outputText,showDiff:e.showDiff,diffTokens:e.diffTokens,onChange:e.onChange,onContextMenu:e.onContextMenu}),r(Ft,{insertNotice:e.insertNotice,statusNotice:e.statusNotice,idleText:e.lastUsedModel?`Last refined \xB7 ${e.lastUsedModel}`:"Ready"})]})}var Ti=500,Ri=5e3;function Ut(e){return e>=1e3**3?`${(e/1e3**3).toFixed(1)} GB`:`${Math.round(e/1e3**2)} MB`}function Ci(e){return e.runtime.status==="installing"||e.server.state==="starting"||e.models.some(t=>t.status==="downloading")}function Ei(e){return typeof e=="object"&&e!==null&&typeof e.ok=="boolean"}function Ai(e){let[t,n]=g(null),[o,i]=g(null),[s,d]=g(null),a=y(!0),l=h(f=>{if(a.current){if(!Ei(f)){i("Local Whisper returned an unexpected response.");return}f.state&&n(f.state),i(f.ok?null:f.message)}},[]),c=h(()=>e.call(K.state).then(l,()=>a.current&&i("Could not load Local Whisper status.")),[e,l]),p=h(async(f,b,v)=>{d(f);try{l(await e.call(b,v))}catch{a.current&&i("Local Whisper request failed. Try again.")}finally{a.current&&d(null)}},[e,l]);T(()=>(a.current=!0,c(),()=>{a.current=!1}),[c]);let m=t?Ci(t):!1;return T(()=>{let f=setInterval(()=>void c(),m?Ti:Ri);return()=>clearInterval(f)},[m,c]),{state:t,error:o,pending:s,run:p}}function Vt({tone:e}){return r("span",{"aria-hidden":"true",style:{width:9,height:9,borderRadius:"50%",marginTop:4,flex:"none",background:{ok:"var(--ds-success)",warn:"var(--ds-warn)",err:"var(--ds-danger)",busy:"var(--ds-accent)",idle:"var(--ds-text-muted)"}[e]}})}function oo({value:e,label:t}){let n=Math.round(e*100);return r("div",{role:"progressbar","aria-label":t,"aria-valuenow":n,"aria-valuemin":0,"aria-valuemax":100,style:{height:5,minWidth:80,background:"var(--ds-bg-hover)",borderRadius:3,overflow:"hidden"},children:r("div",{style:{width:`${n}%`,height:"100%",background:"var(--ds-accent)"}})})}var dt={display:"flex",gap:10,alignItems:"flex-start",padding:"10px 12px",borderRadius:6,border:"1px solid var(--ds-border)"},le={color:"var(--ds-text-muted)",fontSize:11};function Pi(e){let{runtime:t,server:n,activeModelId:o}=e;return t.status==="not-installed"?{tone:"idle",title:"Runtime not installed",detail:`whisper.cpp ${t.version} \xB7 requires ${t.requirements.join(", ")||"no extra components"}`,action:{label:"Install runtime",method:K.installRuntime,primary:!0}}:t.status==="installing"?{tone:"busy",title:`Installing runtime\u2026 ${Math.round((t.progress??0)*100)}%`,detail:"Verifying the download as it arrives.",action:{label:"Cancel",method:K.cancelRuntimeInstall}}:n.state==="running"?{tone:"ok",title:"Running",detail:`Model ${n.modelId} \xB7 on this device (127.0.0.1) \xB7 managed by Draft Studio`,action:{label:"Stop",method:K.stop}}:n.state==="starting"?{tone:"busy",title:"Starting\u2026",detail:`Loading model ${n.modelId}.`}:n.state==="crashed"?{tone:"err",title:"Stopped unexpectedly",detail:`Exit code ${n.exitCode??"unknown"}. Logs contain no audio or transcripts.`,action:{label:"Restart",method:K.start,primary:!0}}:o?{tone:"warn",title:"Stopped",detail:"Starts automatically when you dictate.",action:{label:"Start",method:K.start}}:{tone:"warn",title:"Runtime installed",detail:"Download a model below and choose Use to start."}}function Di({model:e,state:t,pending:n,onRun:o}){let i=t.activeModelId===e.id,s=t.runtime.status==="installed"&&!i,d=p=>`${p}:${e.id}`,a={modelId:e.id},l=null,c;return e.status==="downloading"?(l=u(j,{children:[r(oo,{value:e.progress??0,label:`Downloading ${e.label}`}),u("span",{style:le,children:[Math.round((e.progress??0)*100),"% of ",Ut(e.sizeBytes)]})]}),c=r("button",{type:"button",className:"ds-btn",onClick:()=>o(d("cancel"),K.cancelModelDownload,a),children:"Cancel"})):e.status==="available"?c=u("button",{type:"button",className:"ds-btn",disabled:n===d("download"),onClick:()=>o(d("download"),K.downloadModel,a),children:["Download ",Ut(e.sizeBytes)]}):(l=i?r("span",{className:"ds-tag",children:"Active"}):n===d("use")?r("span",{className:"ds-tag",children:"Loading\u2026"}):r("span",{className:"ds-tag",children:"Installed"}),c=u(j,{children:[s&&r("button",{type:"button",className:"ds-btn",disabled:n!==null,onClick:()=>o(d("use"),K.selectModel,a),children:"Use"}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:i||n!==null,title:i?"Choose another model before removing this one":void 0,"aria-label":`Remove ${e.label}`,onClick:()=>o(d("remove"),K.removeModel,a),children:"Remove"})]})),u("tr",{style:i?{background:"color-mix(in srgb, var(--ds-accent) 10%, transparent)"}:void 0,children:[u("td",{style:{padding:"8px 6px"},children:[r("strong",{children:e.label})," ",e.recommended&&r("span",{className:"ds-tag",children:"Recommended"})]}),u("td",{style:{padding:"8px 6px",...le},children:[Ut(e.sizeBytes)," disk",e.memoryEstimate?u(j,{children:[r("br",{}),e.memoryEstimate," RAM"]}):null]}),r("td",{style:{padding:"8px 6px"},children:r("div",{style:{display:"flex",flexDirection:"column",gap:4},children:l})}),r("td",{style:{padding:"8px 6px",textAlign:"right",whiteSpace:"nowrap"},children:r("div",{style:{display:"inline-flex",gap:6},children:c})})]})}function ki(e,t){let n=e==="local-whisper";return n&&t==="none"?{offline:!0,text:"Audio and text stay on this device."}:n?{offline:!1,text:"Audio stays on this device. Cleanup sends the transcript to your selected cleanup model."}:{offline:!1,text:"Audio leaves this device for transcription."}}function ro({rpc:e,sttProvider:t,llmProvider:n,onApplyPreset:o,onReadyChange:i}){let{state:s,error:d,pending:a,run:l}=Ai(e),c=ki(t,n),p=!!(s?.platform.supported&&s.runtime.status==="installed"&&s.activeModelId!==null),m=y(null),f=y(i);return f.current=i,T(()=>{s&&(m.current!==null&&m.current!==p&&f.current?.(p),m.current=p)},[s,p]),u("section",{className:"ds-pane",style:{flex:"none"},"aria-labelledby":"ds-lw-title",children:[u("div",{className:"ds-pane-header",children:[r("h2",{id:"ds-lw-title",className:"ds-pane-title",style:{margin:0},children:"Local Whisper"}),r("span",{className:"ds-tag",children:s?s.platform.supported?p?"Ready":"Not set up":"Unavailable":"Loading\u2026"})]}),u("div",{style:{display:"flex",flexDirection:"column",gap:14,padding:14},children:[r("p",{style:{...le,margin:0},children:"Transcribe on this device. Audio is never sent anywhere when Local Whisper is the speech provider."}),(d||s?.lastError)&&r("div",{role:"alert",style:{...dt,borderColor:"var(--ds-danger)",color:"var(--ds-danger)",fontSize:12},children:d??s?.lastError?.message}),s&&!s.platform.supported&&u("div",{style:dt,children:[r(Vt,{tone:"err"}),u("div",{children:[r("strong",{children:"Not available on this computer"}),r("div",{style:le,children:s.platform.message})]})]}),s?.platform.supported&&r(Mi,{state:s,pending:a,onRun:l}),s?.platform.supported&&u("div",{children:[u("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"baseline"},children:[r("span",{className:"ds-field-label",children:"Models \xB7 multilingual"}),r("span",{style:le,children:"Stored in this computer's app data"})]}),u("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:12},children:[r("thead",{children:r("tr",{children:["Model","Size","Status",""].map(b=>r("th",{style:{textAlign:"left",...le,fontWeight:600,padding:"4px 6px"},children:b},b))})}),r("tbody",{children:s.models.map(b=>r(Di,{model:b,state:s,pending:a,onRun:l},b.id))})]})]}),u("div",{style:dt,children:[r(Vt,{tone:c.offline?"ok":"warn"}),u("div",{style:{flex:1},children:[r("strong",{children:c.offline?"Fully offline":"Not fully offline"}),r("div",{style:le,children:c.text})]}),!c.offline&&r("button",{type:"button",className:"ds-btn",onClick:()=>o({sttProvider:"local-whisper",llmProvider:"none"}),children:"Use offline preset"})]})]})]})}function Mi({state:e,pending:t,onRun:n}){let o=Pi(e);return u("div",{style:dt,"aria-live":"polite",children:[r(Vt,{tone:o.tone}),u("div",{style:{flex:1,minWidth:0},children:[r("strong",{children:o.title}),r("div",{style:le,children:o.detail}),e.runtime.status==="installing"&&r("div",{style:{marginTop:6},children:r(oo,{value:e.runtime.progress??0,label:"Installing runtime"})})]}),o.action&&r("button",{type:"button",className:o.action.primary?"ds-btn ds-btn-primary":"ds-btn",disabled:t==="runtime",onClick:()=>n("runtime",o.action.method),children:o.action.label})]})}function Ni({statusMessage:e}){return u("div",{className:"ds-vis-header",children:[u("div",{children:[r("h3",{id:"ds-visibility-heading",className:"ds-vis-title",children:"Where Draft Studio Appears"}),r("p",{className:"ds-vis-subtitle",children:"Control whether Draft Studio appears inside Projects and in chat composers."})]}),r("div",{className:"ds-vis-status-slot",children:e?r("span",{role:"status",className:"ds-vis-status",children:e}):null})]})}function io({labelId:e,title:t,helpText:n,checked:o,disabled:i,onToggle:s}){return u("div",{className:"ds-toggle-card",children:[u("div",{className:"ds-toggle-copy",children:[r("span",{id:e,className:"ds-toggle-title",children:t}),r("small",{className:"ds-vis-help",children:n})]}),r("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":o,"aria-labelledby":e,disabled:i,onClick:s})]})}function lt(e){Z();let t=Re(),[n,o]=g(!1),[i,s]=g(null),[d,a]=g(null),l=async c=>{o(!0),a(null),s("Saving\u2026");try{await Ke(we,c),s("Saved")}catch(p){s(null),a(p instanceof Error?p.message:"Could not update visibility settings.")}finally{o(!1)}};return u("section",{className:"ds-vis-section","aria-labelledby":"ds-visibility-heading",children:[r(Ni,{statusMessage:i}),d?r("div",{role:"alert",className:"ds-vis-error",children:d}):null,u("div",{className:"ds-vis-controls",children:[r(io,{labelId:"ds-vis-projects-label",title:"Draft Studio tab in projects",helpText:"Display a dedicated Draft Studio tab inside each project with project-scoped drafts.",checked:t.showInProjects,disabled:n,onToggle:()=>void l({showInProjects:!t.showInProjects})}),r(io,{labelId:"ds-vis-mic-label",title:"Composer mic button",helpText:"Show the voice dictation mic button inside chat composers.",checked:t.composerMicEnabled,disabled:n,onToggle:()=>void l({composerMicEnabled:!t.composerMicEnabled})})]}),u("p",{className:"ds-vis-note",children:["Tip: You can hide or reorder the global ",r("strong",{children:"Draft Studio"})," item in Zana\u2019s left sidebar using Zana\u2019s sidebar customize menu."]})]})}function zt(e){if(typeof e!="string")return[];let t=new Set,n=/[,\n]/;for(let o of e.split(n)){let i=o.trim().slice(0,80);if(i&&t.add(i),t.size>=200)break}return[...t]}function so(e,t){let n=zt(t);if(n.length===0)return[...e];let o=new Set(e),i=[...e];for(let s of n){if(i.length>=200)break;o.has(s)||(o.add(s),i.push(s))}return i}function Bt(e){return e.join(`
`)}var ao=[100,500,2e3,0],lo=[30,90,365,0];function _i(e){return!(e===!1||typeof e=="string"&&e.trim().toLowerCase()==="false")}function co(e,t,n){let o=typeof e=="number"?e:typeof e=="string"&&e.trim()!==""?Number(e):Number.NaN;if(!Number.isFinite(o)||o<0)return t;let i=Math.round(o);return Math.min(n,i)}function Li(e){return co(e,500,5e4)}function Oi(e){return co(e,90,3650)}function uo(e){let t=e??{};return{historyEnabled:_i(t.historyEnabled),historyMaxEntries:Li(t.historyMaxEntries),historyMaxDays:Oi(t.historyMaxDays)}}function mo(){if(!(typeof navigator>"u"))return navigator.mediaDevices}function Hi(e){return e.replace(/^default\s*[-–:]\s*/i,"").trim()}function fo(e){let t=e instanceof Error?e.name:"";return t==="NotAllowedError"||t==="SecurityError"}function po(e){let t=e.filter(a=>a.kind==="audioinput"),n=t.some(a=>!!a.label?.trim()),o=null,i=[],s=new Set,d=1;for(let a of t){let l=a.label?.trim()??"";if(a.deviceId===F){l&&(o=Hi(l)||l);continue}!a.deviceId||s.has(a.deviceId)||(s.add(a.deviceId),i.push({deviceId:a.deviceId,label:l||`Microphone ${d}`,isDefault:!1}),d++)}return{devices:i,defaultDeviceLabel:o,labelsAvailable:n}}async function ji(e){if(!e.getUserMedia||!e.enumerateDevices)return{ok:!1,permissionDenied:!1};try{return(await e.getUserMedia({audio:!0})).getTracks().forEach(n=>n.stop()),{ok:!0,rawDevices:await e.enumerateDevices()}}catch(t){return fo(t)?{ok:!1,permissionDenied:!0}:(console.warn("Draft Studio failed to refresh audio input devices",t),{ok:!1,permissionDenied:!1})}}async function go(e={}){let t=e.mediaDevices??mo();if(!t?.enumerateDevices)return{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:!1,supported:!1,error:null};let n;try{n=await t.enumerateDevices()}catch(s){return console.warn("Draft Studio failed to enumerate audio input devices",s),{devices:[],defaultDeviceLabel:null,labelsAvailable:!1,permissionDenied:fo(s),supported:!0,error:"Could not list microphones. Using System default."}}let o=po(n),i=!1;if(e.requestPermissionIfUnlabeled&&!o.labelsAvailable){let s=await ji(t);s.ok?o=po(s.rawDevices):i=s.permissionDenied}return{...o,permissionDenied:i,supported:!0,error:null}}function bo(e,t=mo()){if(!t?.addEventListener||!t?.removeEventListener)return()=>{};let n=()=>e();return t.addEventListener("devicechange",n),()=>t.removeEventListener?.("devicechange",n)}function vo(){let[e,t]=g([]),[n,o]=g(null),[i,s]=g(!0),[d,a]=g(!1),[l,c]=g(null),[p,m]=g(!1),f=y(!0),b=y(0),v=h(async(w=!1)=>{let S=++b.current;f.current&&m(!0);try{let I=await go({requestPermissionIfUnlabeled:w});if(!f.current||b.current!==S)return;t(I.devices),o(I.defaultDeviceLabel),s(I.labelsAvailable),a(I.permissionDenied),c(I.error)}catch(I){if(console.warn("Draft Studio audio device lookup failed",I),!f.current||b.current!==S)return;t([]),c("Could not list microphones. Using System default.")}finally{f.current&&b.current===S&&m(!1)}},[]);return T(()=>{f.current=!0,v(!1);let w=bo(()=>{v(!1)});return()=>{f.current=!1,b.current++,w()}},[v]),{devices:e,defaultDeviceLabel:n,labelsAvailable:i,permissionDenied:d,error:l,isRefreshing:p,refresh:v}}var $i={"Voice & transcription":[{key:"sttProvider",label:"Speech-to-text provider",options:["system","google-gemini","openai","local-whisper"],help:"Only configured speech providers are shown. Add API keys in Zana\u2019s Draft Studio plugin settings or set up Local Whisper below."},{key:"inputLanguage",label:"Input language",options:Je.map(e=>e.code),help:"Spoken language for transcription, or Detect automatically."},{key:"dictionary",label:"Personal dictionary",help:"Add specific names, acronyms, or technical terms to guarantee accurate spelling."}],"Draft Studio":[{key:"tone",label:"Cleanup tone",options:[...gn],help:"Fixes grammar and clarity in the original language without extending text length."},{key:"customPrompt",label:"Custom cleanup instructions",multiline:!0}],Connections:[]},Gt={sttProvider:"system",inputLanguage:"auto",tone:"standard"},ho={...Object.fromEntries(Je.map(e=>[e.code,e.label])),standard:"Standard (Fix & clarify)",grammar:"Grammar only",casual:"Casual",conversational:"Conversational",formal:"Professional",technical:"Technical",custom:"Custom",system:"Zana voice",none:"Off",assistant:"Zana assistant",openai:"OpenAI",anthropic:"Anthropic",google:"Google AI","google-gemini":"Google Gemini","local-whisper":"Local Whisper (on this device)"};function Gi(e,t,n){return e.error?{warn:!0,text:e.error}:e.permissionDenied?{warn:!0,text:"Microphone permission denied. Allow microphone access in system settings to see device names."}:t.micDeviceId!==F&&!n?{warn:!0,text:"Selected microphone is currently disconnected. Recording will fall back to System default until reconnected."}:!e.labelsAvailable&&e.devices.length>0?{warn:!1,text:"Device names are hidden until microphone access is granted. Click Refresh to detect names."}:t.micDeviceId===F?{warn:!1,text:"Uses your OS default input device. Saved selection applies to Draft Studio and Composer dictation."}:{warn:!1,text:`Using ${n?.label??(t.micLabel||t.micDeviceId)}. Saved until you choose another mic.`}}function Wi({prefs:e,audio:t,onSelect:n}){let o=t.devices.find(l=>l.deviceId===e.micDeviceId),i=e.micDeviceId!==F&&!o,s=Gi(t,e,o),d=t.defaultDeviceLabel?`System default (${t.defaultDeviceLabel})`:"System default",a=l=>{if(l===F){n(F,"");return}let c=t.devices.find(p=>p.deviceId===l);n(l,c?.label??e.micLabel)};return u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-mic-select",className:"ds-settings-row-label",children:"Input microphone"}),u("div",{className:"ds-audio-status",role:t.error?"alert":void 0,children:[r("span",{className:`ds-audio-dot ${s.warn?"warn":""}`,"aria-hidden":"true"}),r("span",{children:s.text})]})]}),r("div",{className:"ds-settings-row-control",children:u("div",{className:"ds-mic-row",children:[u("select",{id:"ds-mic-select","aria-label":"Input microphone",className:"ds-select",value:e.micDeviceId,onChange:l=>a(l.target.value),children:[r("option",{value:F,children:d}),t.devices.map(l=>r("option",{value:l.deviceId,children:l.label},l.deviceId)),i&&r("option",{value:e.micDeviceId,children:`${e.micLabel||e.micDeviceId} (Disconnected)`})]}),r("button",{type:"button",className:"ds-btn",onClick:()=>void t.refresh(!0),disabled:t.isRefreshing,"aria-label":"Refresh microphones",title:"Refresh connected audio input devices",children:t.isRefreshing?"Refreshing\u2026":"\u21BB Refresh"})]})})]})}function Yi({prefs:e,onToggle:t,onVolumeChange:n}){let o=()=>{e.soundCuesEnabled&&V("start",{enabled:!0,volume:e.soundCuesVolume})};return u(j,{children:[u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[r("span",{id:"ds-sound-cues-label",className:"ds-settings-row-label",children:"Sound cues & chimes"}),r("small",{className:"ds-settings-row-help",children:"Play a subtle chime when dictation starts, finishes, or encounters an error."})]}),r("div",{className:"ds-settings-row-control end",children:r("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e.soundCuesEnabled,"aria-labelledby":"ds-sound-cues-label",onClick:t})})]}),u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-chime-volume",className:"ds-settings-row-label",children:"Chime volume"}),r("small",{className:"ds-settings-row-help",children:"Adjust playback volume for start, stop, and error cues."})]}),r("div",{className:`ds-settings-row-control ${e.soundCuesEnabled?"":"disabled"}`,children:u("div",{className:"ds-volume-controls",children:[r("input",{id:"ds-chime-volume",type:"range",className:"ds-volume-slider","aria-label":"Chime volume",min:0,max:100,step:5,value:e.soundCuesVolume,disabled:!e.soundCuesEnabled,onChange:i=>n(Number(i.target.value)),onPointerUp:o,onKeyUp:i=>{["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(i.key)&&o()}}),u("span",{className:"ds-volume-pct",children:[e.soundCuesVolume,"%"]}),r("button",{type:"button",className:"ds-btn",disabled:!e.soundCuesEnabled,onClick:o,children:"Test chime"})]})})]})]})}function qi({values:e,onSave:t}){let n=N(()=>oe(e),[e]),o=vo();return u("section",{id:"ds-sec-audio",className:"ds-settings-section","aria-labelledby":"ds-audio-feedback-title",children:[u("div",{className:"ds-settings-section-head",children:[r("h2",{id:"ds-audio-feedback-title",className:"ds-settings-section-title",children:"Audio & Feedback"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>t({micDeviceId:F,micLabel:"",soundCuesEnabled:String(!0),soundCuesVolume:String(75)}),children:"Reset"})]}),r(Wi,{prefs:n,audio:o,onSelect:(d,a)=>t({micDeviceId:d,micLabel:a})}),r(Yi,{prefs:n,onToggle:()=>{let d=!n.soundCuesEnabled;t({soundCuesEnabled:String(d)}),d&&V("start",{enabled:!0,volume:n.soundCuesVolume})},onVolumeChange:d=>t({soundCuesVolume:String(d)})})]})}function Ki(e){return e===0?"Unlimited":`${e.toLocaleString()} entries`}function Zi(e){return e===0?"Forever":e===365?"1 year":`${e} days`}function yo(e,t){return e.includes(t)?[...e]:[...e,t]}function Xi({enabled:e,onToggle:t}){return u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[r("span",{id:"ds-history-enabled-label",className:"ds-settings-row-label",children:"Save activity history"}),r("small",{className:"ds-settings-row-help",children:"Store text and metadata from dictations and Draft Studio refinements locally. Audio recordings are never saved."})]}),r("div",{className:"ds-settings-row-control end",children:r("button",{type:"button",className:"ds-switch",role:"switch","aria-checked":e,"aria-labelledby":"ds-history-enabled-label",onClick:t})})]})}function Ji({prefs:e,onSave:t}){let n=N(()=>yo(ao,e.historyMaxEntries),[e.historyMaxEntries]),o=N(()=>yo(lo,e.historyMaxDays),[e.historyMaxDays]);return u(j,{children:[u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-history-max-entries",className:"ds-settings-row-label",children:"Maximum entries"}),r("small",{className:"ds-settings-row-help",children:"Starred entries are exempt from automatic pruning."})]}),r("div",{className:"ds-settings-row-control",children:r("select",{id:"ds-history-max-entries",className:"ds-select","aria-label":"Maximum history entries",value:String(e.historyMaxEntries),onChange:i=>t({historyMaxEntries:i.target.value}),children:n.map(i=>r("option",{value:String(i),children:Ki(i)},i))})})]}),u("div",{className:"ds-settings-row",children:[u("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-history-max-days",className:"ds-settings-row-label",children:"Retention period"}),r("small",{className:"ds-settings-row-help",children:"Older non-starred entries are pruned automatically."})]}),r("div",{className:"ds-settings-row-control",children:r("select",{id:"ds-history-max-days",className:"ds-select","aria-label":"History retention period",value:String(e.historyMaxDays),onChange:i=>t({historyMaxDays:i.target.value}),children:o.map(i=>r("option",{value:String(i),children:Zi(i)},i))})})]})]})}function Qi({includeStarred:e,clearing:t,onIncludeStarredChange:n,onCancel:o,onConfirm:i}){return u("div",{role:"alertdialog","aria-label":"Confirm clear activity history",className:"ds-settings-confirm",children:[u("div",{style:{display:"flex",flexDirection:"column",gap:4},children:[r("strong",{style:{fontSize:12},children:"Clear all activity history?"}),u("label",{style:{display:"inline-flex",alignItems:"center",gap:6,fontSize:11.5,cursor:"pointer"},children:[r("input",{type:"checkbox",checked:e,onChange:s=>n(s.target.checked)}),r("span",{children:"Also delete starred entries"})]})]}),u("div",{style:{display:"flex",gap:6},children:[r("button",{type:"button",className:"ds-btn",disabled:t,onClick:o,children:"Cancel"}),r("button",{type:"button",className:"ds-btn ds-btn-danger",disabled:t,onClick:i,children:t?"Clearing\u2026":"Confirm clear"})]})]})}function es({rpc:e}){let[t,n]=g(!1),[o,i]=g(!1),[s,d]=g(!1),[a,l]=g(null),c=async()=>{d(!0),l(null);try{let p=await e.call(Be,{includeStarred:o});n(!1),i(!1),p?.ok?l(p.deletedCount===0?"No matching history entries to clear.":`Cleared ${p.deletedCount} history ${p.deletedCount===1?"entry":"entries"}.`):l("History storage is unavailable.")}catch{l("Could not clear history.")}finally{d(!1)}};return r("div",{className:`ds-settings-row ${t?"stacked":""}`,children:t?r(Qi,{includeStarred:o,clearing:s,onIncludeStarredChange:i,onCancel:()=>n(!1),onConfirm:()=>void c()}):u(j,{children:[u("div",{className:"ds-settings-row-info",children:[r("span",{className:"ds-settings-row-label",children:"Clear history"}),r("small",{className:"ds-settings-row-help",children:"Remove stored dictation and refinement history from this machine."}),a?r("div",{role:"status",style:{fontSize:11.5,color:"var(--ds-text-muted)",marginTop:4},children:a}):null]}),r("div",{className:"ds-settings-row-control end",children:r("button",{type:"button",className:"ds-btn ds-btn-danger",onClick:()=>{i(!1),n(!0)},children:"Clear history"})})]})})}function ts({rpc:e,values:t,onSave:n}){let o=N(()=>uo(t),[t]);return u("section",{id:"ds-sec-history",className:"ds-settings-section","aria-labelledby":"ds-history-privacy-title",children:[u("div",{className:"ds-settings-section-head",children:[r("h2",{id:"ds-history-privacy-title",className:"ds-settings-section-title",children:"History & Privacy"}),r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>n({historyEnabled:String(!0),historyMaxEntries:String(500),historyMaxDays:String(90)}),children:"Reset"})]}),r(Xi,{enabled:o.historyEnabled,onToggle:()=>n({historyEnabled:String(!o.historyEnabled)})}),r(Ji,{prefs:o,onSave:n}),r(es,{rpc:e})]})}function ns({terms:e,atLimit:t,onRemove:n,onClearAll:o}){return u(j,{children:[r("div",{className:"ds-dict-well",children:e.length>0?r("ul",{className:"ds-dict-pills","aria-label":"Dictionary terms",children:e.map(i=>u("li",{className:"ds-dict-pill",children:[r("span",{className:"ds-dict-pill-text",children:i}),r("button",{type:"button",className:"ds-dict-pill-remove",onClick:()=>n(i),"aria-label":`Remove ${i}`,title:`Remove ${i}`,children:"\xD7"})]},i))}):r("span",{className:"ds-dict-empty",children:"No terms added yet. Type a term above or paste a comma-separated list."})}),u("div",{className:"ds-dict-footer",children:[u("span",{className:"ds-dict-count",children:[e.length===1?"1 term active":`${e.length} terms active`,t?` (max ${200})`:""]}),r("button",{type:"button",className:"ds-btn ds-dict-clear-btn",onClick:o,disabled:e.length===0,children:"Clear all"})]})]})}function os({label:e,help:t,value:n,resetSignal:o,onChange:i}){let[s,d]=g(""),a=N(()=>zt(n),[n]),l=a.length>=200;T(()=>{o>0&&d("")},[o]);let c=()=>{let m=s.trim();if(!m||l)return;let f=so(a,m);d(""),f.length!==a.length&&i(Bt(f))};return u("div",{className:"ds-settings-row stacked",children:[u("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:"ds-dictionary-input",className:"ds-settings-row-label",children:e}),t&&r("small",{className:"ds-settings-row-help",children:t})]}),u("div",{className:"ds-dict-container",children:[u("div",{className:"ds-dict-input-row",children:[r("input",{id:"ds-dictionary-input",type:"text",className:"ds-dict-input",value:s,onChange:m=>d(m.target.value),onKeyDown:m=>{m.key==="Enter"&&(m.preventDefault(),c())},onPaste:m=>{let f=m.clipboardData?.getData("text");if(!f||!/[\r\n]/.test(f))return;m.preventDefault();let b=m.currentTarget.selectionStart??s.length,v=m.currentTarget.selectionEnd??s.length;d(s.slice(0,b)+f.replace(/[\r\n]+/g,", ")+s.slice(v))},placeholder:"Type a term and press Enter (or paste comma-separated)...",disabled:l}),r("button",{type:"button",className:"ds-btn ds-btn-primary ds-dict-add-btn",onClick:c,disabled:!s.trim()||l,children:"+ Add"})]}),r(ns,{terms:a,atLimit:l,onRemove:m=>i(Bt(a.filter(f=>f!==m))),onClearAll:()=>{d(""),i("")}})]})]})}function rs(e,t,n){let o=e.options;if(o&&e.key==="inputLanguage"&&t&&!o.includes(t))o=[...o,t];else if(o&&e.key==="sttProvider"){let s=new Set(n);s.add("system"),o=o.filter(d=>s.has(d))}let i=!!(e.key==="sttProvider"&&t&&o&&!o.includes(t));return{optionValues:o,isUnconfiguredSelection:i}}function is({field:e,values:t,availableSttProviders:n,resetSignal:o,onSave:i}){if(e.key==="dictionary")return r(os,{label:e.label,help:e.help,value:t.dictionary??"",resetSignal:o,onChange:c=>i({dictionary:c})});let s=t[e.key]??Gt[e.key]??"",{optionValues:d,isUnconfiguredSelection:a}=rs(e,s,n),l=`ds-setting-${e.key}`;return u("div",{className:`ds-settings-row ${e.multiline?"stacked":""}`,children:[u("div",{className:"ds-settings-row-info",children:[r("label",{htmlFor:l,className:"ds-settings-row-label",children:e.label}),e.help&&r("small",{className:"ds-settings-row-help",children:e.help})]}),r("div",{className:"ds-settings-row-control",children:d?u("select",{id:l,className:"ds-select",value:a?"":s,onChange:c=>i({[e.key]:c.target.value}),children:[a&&r("option",{value:"",disabled:!0,hidden:!0,children:`${ho[s]??s} (Not configured)`}),d.map(c=>r("option",{value:c,children:ho[c]??c},c))]}):e.multiline?r("textarea",{id:l,className:"ds-custom-prompt-input",value:t[e.key]??"",onChange:c=>i({[e.key]:c.target.value})}):r("input",{id:l,type:e.secret?"password":"text",className:"ds-select",value:t[e.key]??"",onChange:c=>i({[e.key]:c.target.value}),placeholder:e.secret?"Enter API key\u2026":void 0})})]})}function ss(e){let[t,n]=g(e[0]?.id??"ds-sec-voice"),o=y(null);T(()=>{let s=o.current;if(!s)return;let d=()=>{let a=s.scrollTop+40,l=e[0]?.id??"ds-sec-voice";for(let c of e){let p=document.getElementById(c.id);p&&p.offsetTop-s.offsetTop<=a&&(l=c.id)}n(l)};return s.addEventListener("scroll",d,{passive:!0}),()=>s.removeEventListener("scroll",d)},[e]);let i=h(s=>{n(s);let d=document.getElementById(s);d&&typeof d.scrollIntoView=="function"&&d.scrollIntoView({behavior:"smooth",block:"start"})},[]);return{activeSectionId:t,scrollRef:o,jumpToSection:i}}function $t({category:e,id:t,titleId:n,values:o,availableSttProviders:i,resetSignal:s,onSave:d,onResetVoice:a}){let l=$i[e]??[];return u("section",{id:t,className:"ds-settings-section","aria-labelledby":n,children:[u("div",{className:"ds-settings-section-head",children:[r("h2",{id:n,className:"ds-settings-section-title",children:e}),e!=="Connections"?r("button",{type:"button",className:"ds-btn ds-btn-ghost",onClick:()=>{e==="Voice & transcription"&&a(),d(Object.fromEntries(l.map(c=>[c.key,Gt[c.key]??""])))},children:"Reset"}):null]}),e==="Connections"?r("p",{className:"ds-settings-note",children:"Manage API keys in Zana\u2019s Draft Studio plugin settings."}):null,l.filter(c=>!(c.key==="customPrompt"&&o.tone!=="custom")).map(c=>r(is,{field:c,values:o,availableSttProviders:i,resetSignal:s,onSave:d},c.key))]})}function as(e){let[t,n]=g({}),[o,i]=g(["system"]),[s,d]=g("Loading\u2026"),[a,l]=g(null),[c,p]=g(0),m=y(0),f=y({}),b=y(!0),v=y(e);v.current=e;let w=h(()=>{v.current.call(pe).then(x=>{b.current&&i(We(x))}).catch(()=>{})},[]);se($e,w),se(Ge,w),T(()=>{b.current=!0;let x=!0;return v.current.call(me).then(P=>{if(!x)return;let E=P||{};f.current=E,n(E),be(E),d("Saved")}).catch(()=>{x&&d("Could not load settings")}),w(),()=>{x=!1,b.current=!1}},[w]);let S=h(x=>{let P=++m.current,E=f.current={...f.current,...x};n(E),be(E),d("Saving\u2026"),v.current.call(re,E).then(()=>{P===m.current&&(l(null),d("Saved"))}).catch(()=>{P===m.current&&(l(E),d("Could not save settings."))})},[]),I=h(()=>p(x=>x+1),[]);return{values:t,availableSttProviders:o,status:s,failedPatch:a,resetSignal:c,refreshStatus:w,save:S,triggerVoiceReset:I}}function So({rpc:e,onBack:t,pluginId:n}){Z();let o=as(e),i=N(()=>[{id:"ds-sec-voice",label:"Voice & transcription"},{id:"ds-sec-whisper",label:"Local Whisper"},{id:"ds-sec-audio",label:"Audio & Feedback"},{id:"ds-sec-studio",label:"Draft Studio"},{id:"ds-sec-history",label:"History & Privacy"},{id:"ds-sec-connections",label:"Connections"},...n?[{id:"ds-sec-visibility",label:"Visibility"}]:[]],[n]),{activeSectionId:s,scrollRef:d,jumpToSection:a}=ss(i);return u("div",{className:"ds-settings-shell",children:[u("div",{className:"ds-settings-topbar",children:[u("div",{className:"ds-settings-heading-group",children:[r("h1",{className:"ds-settings-title",children:"Settings"}),r("span",{className:"ds-settings-subtitle",children:"Configure voice and cleanup defaults"})]}),u("div",{className:"ds-settings-topbar-right",children:[u("div",{className:"ds-settings-status",children:[r("span",{role:"status",children:o.status}),o.failedPatch?r("button",{type:"button",className:"ds-btn",onClick:()=>o.save(o.failedPatch),children:"Retry"}):null]}),r("button",{type:"button",className:"ds-btn",onClick:t,children:"Back to Studio"})]})]}),u("div",{className:"ds-settings-body",children:[r("nav",{className:"ds-settings-nav","aria-label":"Settings sections",children:i.map(l=>r("button",{type:"button",className:"ds-settings-nav-item","aria-current":s===l.id?"true":void 0,onClick:()=>a(l.id),children:l.label},l.id))}),r("main",{className:"ds-settings-scroll",ref:d,children:u("div",{className:"ds-settings-content",children:[r($t,{category:"Voice & transcription",id:"ds-sec-voice",titleId:"ds-voice-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),r("div",{id:"ds-sec-whisper",className:"ds-settings-section",children:r(ro,{rpc:e,sttProvider:o.values.sttProvider??Gt.sttProvider,llmProvider:o.values.llmProvider,onApplyPreset:o.save,onReadyChange:o.refreshStatus})}),r(qi,{values:o.values,onSave:o.save}),r($t,{category:"Draft Studio",id:"ds-sec-studio",titleId:"ds-studio-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),r(ts,{rpc:e,values:o.values,onSave:o.save}),r($t,{category:"Connections",id:"ds-sec-connections",titleId:"ds-connections-title",values:o.values,availableSttProviders:o.availableSttProviders,resetSignal:o.resetSignal,onSave:o.save,onResetVoice:o.triggerVoiceReset}),n?r("div",{id:"ds-sec-visibility",className:"ds-settings-section",children:r(lt,{pluginId:n})}):null]})})]})]})}function ds(e){try{return Yn(localStorage.getItem(e))}catch{return it}}function ls(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}function cs(){let[e,t]=g(null),n=y(null),[o,i]=g(null),s=y(null),d=h(l=>{n.current=l,t(l)},[]),a=h(l=>{s.current=l,i(l)},[]);return{draftHistoryId:e,draftHistoryIdRef:n,updateDraftHistoryId:d,resultHistoryId:o,resultHistoryIdRef:s,updateResultHistoryId:a}}function us({storageKey:e,activityBusy:t,snapshot:n,draftHistoryIdRef:o,resultHistoryIdRef:i,updateDraftHistoryId:s,updateResultHistoryId:d,applyParsedDraft:a}){let[l,c]=g(null);T(()=>{a(ds(e)),c(e)},[e,a]),T(()=>{l!==e||t||(!n.inputText.trim()&&o.current!==null&&s(null),!n.outputText.trim()&&i.current!==null&&d(null))},[l,e,n.inputText,n.outputText,t,o,i,s,d]),T(()=>{l===e&&ls(e,n)},[l,e,n])}function wo(e,t){let n=Mt(e),o=y(!1),[i,s]=g(!1),[d,a]=g(""),[l,c]=g(""),p=cs(),[m,f]=g("assistant"),[b,v]=g("assistant"),[w,S]=g("system"),[I,x]=g(""),[P,E]=g(R.improve),[D,A]=g("standard"),[_,z]=g(ve),[G,M]=g(""),B=h(()=>{o.current=!0,s(!0)},[]),$=h(C=>{a(C.inputText),c(C.outputText),p.updateDraftHistoryId(C.historyEntryId),p.updateResultHistoryId(C.resultHistoryEntryId),f(C.selectedProviderId),v(C.selectedModelId),o.current=C.userManuallySelected,s(C.userManuallySelected),S(C.sttProvider),x(C.sttModel),E(C.selectedPresetId),A(C.selectedToneId),z(C.targetLanguage),M(C.customPrompt)},[p.updateDraftHistoryId,p.updateResultHistoryId]),X={inputText:d,outputText:l,historyEntryId:p.draftHistoryId,resultHistoryEntryId:p.resultHistoryId,selectedProviderId:m,selectedModelId:b,userManuallySelected:i||o.current,sttProvider:w,sttModel:I,selectedPresetId:P,selectedToneId:D,targetLanguage:_,customPrompt:G};return us({storageKey:n,activityBusy:t,snapshot:X,draftHistoryIdRef:p.draftHistoryIdRef,resultHistoryIdRef:p.resultHistoryIdRef,updateDraftHistoryId:p.updateDraftHistoryId,updateResultHistoryId:p.updateResultHistoryId,applyParsedDraft:$}),{inputText:d,setInputText:a,outputText:l,setOutputText:c,draftHistoryIdRef:p.draftHistoryIdRef,updateDraftHistoryId:p.updateDraftHistoryId,resultHistoryIdRef:p.resultHistoryIdRef,updateResultHistoryId:p.updateResultHistoryId,selectedProviderId:m,setSelectedProviderId:f,selectedModelId:b,setSelectedModelId:v,userManuallySelectedModel:o,markUserManuallySelected:B,sttProvider:w,setSttProvider:S,sttModel:I,setSttModel:x,selectedPresetId:P,setSelectedPresetId:E,selectedToneId:D,setSelectedToneId:A,targetLanguage:_,setTargetLanguage:z,customPrompt:G,setCustomPrompt:M}}var U={FREE_OR_LOCAL:0,NANO:10,FLASH_LITE:12,MINI:20,SPARK:22,FLASH:25,LIGHTWEIGHT:28,OPEN_WEIGHT:32,HAIKU:35,REASONING_MINI:42,NEUTRAL_DEFAULT:50,STANDARD_GPT:60,CODEX:62,PRO:65,SONNET:70,REASONING_FULL:75,FLAGSHIP_PRO:85,OPUS:95},ps=[{pattern:/(?:^|[:\s-])free(?=$|[\s)\]])|\bollama\b|\b:local\b/,rank:U.FREE_OR_LOCAL},{pattern:/\bnano\b/,rank:U.NANO},{pattern:/\bflash[- ]?lite\b/,rank:U.FLASH_LITE},{pattern:/\bo[134][- ]mini\b/,rank:U.REASONING_MINI},{pattern:/\bmini\b/,rank:U.MINI},{pattern:/\bspark\b/,rank:U.SPARK},{pattern:/\bflash\b/,rank:U.FLASH},{pattern:/\b(?:lite|light|micro|tiny|small|instant)\b/,rank:U.LIGHTWEIGHT},{pattern:/\bhaiku\b/,rank:U.HAIKU},{pattern:/\bopus\b/,rank:U.OPUS},{pattern:/\b(?:codex[- ]max|ultra|heavy|max)\b/,rank:U.FLAGSHIP_PRO},{pattern:/\b(?:gpt|o[134])[a-z0-9.-]*[- ]pro\b/,rank:U.FLAGSHIP_PRO},{pattern:/\bsonnet\b/,rank:U.SONNET},{pattern:/\b(?:o1|o3|o4)\b/,rank:U.REASONING_FULL},{pattern:/\bpro\b/,rank:U.PRO},{pattern:/\bcodex\b/,rank:U.CODEX},{pattern:/\bgpt[- ]?\d/,rank:U.STANDARD_GPT},{pattern:/\bdeepseek[- ]?(?:r1|reasoner)\b/,rank:U.REASONING_MINI},{pattern:/\b(?:deepseek|llama|qwen|gemma|mistral)\b/,rank:U.OPEN_WEIGHT}];function Io(e){let n=`${e.id} ${e.label??""}`.toLowerCase().replace(/[_/]+/g," ");for(let o of ps)if(o.pattern.test(n))return o.rank;return U.NEUTRAL_DEFAULT}function ms(e,t){let n=Io(e)-Io(t);return n!==0?n:(e.label||e.id).localeCompare(t.label||t.id,void 0,{sensitivity:"base",numeric:!0})}function Wt(e){return[...e].sort(ms)}var fs={"assistant:assistant":"assistant"};function gs(e,t){return[...e].sort((n,o)=>t(n).localeCompare(t(o),void 0,{sensitivity:"base",numeric:!0}))}function To(e,t){let n=e.toLowerCase();return!!(t.providerId&&n===t.providerId.toLowerCase()||t.familyId&&n.includes(t.familyId.toLowerCase()))}function bs(e){return Gn.map(t=>{let n=To(t.id,e);return{...t,isComposerMatch:n,models:Wt(t.models).map(o=>({...o,isComposerMatch:n}))}})}function vs(e,t){let n=To(e.providerId,t),o=Wt(e.models).map(i=>({id:i.id,key:fs[`${e.providerId}:${i.id}`]??i.id,label:i.label||i.id,providerId:e.providerId,isComposerMatch:n}));return{id:e.providerId,displayName:e.displayName||e.providerId,isComposerMatch:n,error:e.error??null,models:o}}function Ro(e,t){let n=(e??[]).filter(i=>Array.isArray(i.models)&&i.models.length>0),o=n.length===0?bs(t):n.map(i=>vs(i,t));return gs(o,i=>i.displayName||i.id)}function hs(e,t){let n=e.find(o=>o.isComposerMatch&&o.models.length>0)??e.find(o=>o.isComposerMatch);if(n){let o=n.models[0];return{providerId:n.id,modelId:o?o.key||o.id:void 0}}if(t&&t.providerId!=="assistant"){let o=e.find(i=>i.id===t.providerId&&i.models.length>0);if(o){let s=(t.modelId?o.models.find(d=>d.id===t.modelId||d.key===t.modelId):void 0)??o.models[0];return{providerId:o.id,modelId:s?s.key||s.id:void 0}}}return null}function ys(e,t,n){let o=e.indexOf(st),i=o>=0?e.slice(0,o):null,s=o>=0?e.slice(o+st.length):e,d=i?t.filter(a=>a.id===i):t;for(let a of d){let l=a.models.find(c=>c.key===s||c.id===s);if(l)return{providerId:a.id,selectedModelKey:l.key||l.id,actualModelId:l.id}}return{providerId:n,selectedModelKey:"",actualModelId:s}}function xs(e){return e.some(t=>t.providerId!=="assistant"&&Array.isArray(t.models)&&t.models.length>0)}function Co(e,t,n,o){!t.current||n>=Ot.length||(e.current=setTimeout(()=>{t.current&&o()},Ot[n]))}function Ss(e,t,n){let[o,i]=g(null),[s,d]=g(!0),[a,l]=g(null),c=y(0),p=y(null),m=h(()=>{p.current&&clearTimeout(p.current),p.current=null},[]),f=h((b={})=>{let v=b.refresh===!0,w=b.retryAttempt??0;m();let S=++c.current;d(!0),(v||w===0)&&l(null);let I=()=>f({retryAttempt:w+1});e.current.call(ln,v?{refresh:!0}:void 0).then(x=>{if(!t.current||c.current!==S)return;let P=Array.isArray(x)?x:[];i(P),d(!1),!xs(P)&&!v&&Co(p,t,w,I)}).catch(()=>{!t.current||c.current!==S||(d(!1),l("Could not load Composer models. Using Zana Assistant."),Co(p,t,w,I))})},[m,t,e]);return se(Ge,b=>{!t.current||!Array.isArray(b)||(c.current++,i(b),d(!1),l(null),m(),n())}),T(()=>()=>{c.current++,m()},[m]),{discoveredProviders:o,isLoadingModels:s,modelsLoadError:a,loadAvailableModels:f}}function ws({rpcRef:e,providerOptions:t,activeProvider:n,activeModel:o,selectedProviderId:i,setSelectedProviderId:s,setSelectedModelId:d,userManuallySelectedModel:a,onManualModelSelect:l,onErrorNotice:c}){let[p,m]=g(!0),f=y(!0),b=y(0),v=h(I=>{f.current=I,m(I)},[]),w=h(I=>{let x=++b.current,P=f.current;v(I);let E=I?n?.id??"assistant":"none",D=I?o?.id??"assistant":"";e.current.call(re,{llmProvider:E,llmModel:D}).catch(()=>{b.current===x&&v(P),c("Could not update cleanup setting.")})},[o?.id,n?.id,c,e,v]),S=h(I=>{let x=ys(I,t,i);x.selectedModelKey&&(a.current=!0,l?.(),s(x.providerId),d(x.selectedModelKey),f.current&&e.current.call(re,{llmProvider:x.providerId,llmModel:x.actualModelId}).catch(()=>{c("Could not update refinement model setting.")}))},[c,l,t,e,i,d,s,a]);return{autoCleanupEnabled:p,setAutoCleanupEnabled:v,handleToggleAutoCleanup:w,handleGroupedModelChange:S}}function Eo(e){let{rpc:t,mountedRef:n,composerProviderId:o,composerFamilyId:i,selectedProviderId:s,setSelectedProviderId:d,selectedModelId:a,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:p,savedLlmSettings:m,onModelsRealtimeRefresh:f,onErrorNotice:b}=e,v=y(t);v.current=t;let w=Ss(v,n,f),S=N(()=>Ro(w.discoveredProviders,{providerId:o,familyId:i}),[w.discoveredProviders,o,i]),I=N(()=>S.find(D=>D.id===s)??S[0],[S,s]),x=I?.models??[],P=N(()=>x.find(D=>D.id===a||D.key===a)??x[0],[x,a]);T(()=>{if(w.discoveredProviders===null||c.current||S.length===0)return;let D=hs(S,m);D&&(d(D.providerId),D.modelId&&l(D.modelId))},[w.discoveredProviders,S,m,l,d,c]);let E=ws({rpcRef:v,providerOptions:S,activeProvider:I,activeModel:P,selectedProviderId:s,setSelectedProviderId:d,setSelectedModelId:l,userManuallySelectedModel:c,onManualModelSelect:p,onErrorNotice:b});return{isLoadingModels:w.isLoadingModels,modelsLoadError:w.modelsLoadError,loadAvailableModels:w.loadAvailableModels,providerOptions:S,activeProvider:I,activeModel:P,...E}}function Ao(){let[e,t]=g(null),[n,o]=g(null),i=y(null),s=y(null),d=h(()=>{i.current&&(clearTimeout(i.current),i.current=null),s.current&&(clearTimeout(s.current),s.current=null)},[]);T(()=>d,[d]);let a=h((c,p=2500)=>{i.current&&clearTimeout(i.current),t(c),i.current=setTimeout(()=>{t(m=>m===c?null:m)},p)},[]),l=h((c,p=2500)=>{s.current&&clearTimeout(s.current),o(c),s.current=setTimeout(()=>{o(m=>m===c?null:m)},p)},[]);return{statusNotice:e,insertNotice:n,setStatusNotice:t,flashStatusNotice:a,flashInsertNotice:l}}function Is(e,t,n){return e===R.translate?"standard":e===R.custom?"custom":e===R.improve?t:n||"technical"}function Ts(e){return e.presetId&&Le.has(e.presetId)?e.presetId:e.targetLanguage?R.translate:e.tone==="custom"?R.custom:R.improve}function Rs({inputText:e,outputText:t,setInputText:n,flashStatusNotice:o,onPasteUnavailable:i}){let[s,d]=g(!1),[a,l]=g(!1),c=y(null),p=y(null);T(()=>()=>{c.current&&clearTimeout(c.current),p.current&&clearTimeout(p.current)},[]);let m=h(async()=>{let v=await Dn();if(v.status==="ok"){n(w=>fe(w,v.text)),o("Pasted from clipboard into input draft!");return}if(v.status==="empty"){o("Clipboard is empty.");return}i?.(),o(`Clipboard access blocked \u2014 press ${Pn()} to paste.`,4e3)},[o,i,n]),f=h(async()=>{e&&(await ae(e)?(l(!0),c.current&&clearTimeout(c.current),c.current=setTimeout(()=>l(!1),2e3),o("Input draft copied to clipboard!")):o("Failed to copy to clipboard.",3e3))},[o,e]),b=h(async()=>{t&&(await ae(t)?(d(!0),p.current&&clearTimeout(p.current),p.current=setTimeout(()=>d(!1),2e3),o("Refined output copied to clipboard!")):o("Failed to copy to clipboard.",3e3))},[o,t]);return{isCopiedInput:a,isCopiedOutput:s,handlePasteInput:m,handleCopyInput:f,handleCopyOutput:b}}function Cs({rpc:e,mountedRef:t,projectId:n,activeThreadId:o,inputText:i,setOutputText:s,draftHistoryIdRef:d,updateDraftHistoryId:a,updateResultHistoryId:l,selectedPresetId:c,selectedToneId:p,targetLanguage:m,customPrompt:f,activeProvider:b,activeModelId:v,flashStatusNotice:w}){let[S,I]=g(!1),[x,P]=g(null),E=y(0),D=h(()=>{E.current++,t.current&&I(!1)},[t]);T(()=>()=>{E.current++,t.current&&I(!1)},[t,n]);let A=h(async()=>{let z=i.trim();if(!z||S||!v||c===R.custom&&!f.trim())return;let G=Ee.find(L=>L.id===c),M=c===R.custom,B=c===R.translate,$=Is(c,p,G?.tone),X=b?.id??"assistant",C=++E.current;I(!0);try{let L=await e.call(dn,{text:z,tone:$,...B?{targetLanguage:m}:{},...M?{customPrompt:f.trim()}:{},...!M&&!B&&G?.instruction?{instruction:G.instruction}:{},llmProvider:X,llmModel:v,source:"studio",presetId:c,...n?{projectId:n}:{},...o?{threadId:o}:{},...d.current?{historyEntryId:d.current}:{}});if(!t.current||E.current!==C)return;L.ok?(L.historyEntryId&&(a(L.historyEntryId),l(L.historyEntryId)),s(L.text),P(`${b?.displayName||X}: ${L.llmModel||v}`)):w(L.message,4e3)}catch(L){if(!t.current||E.current!==C)return;w(L instanceof Error?L.message:"Refinement request failed.",4e3)}finally{t.current&&E.current===C&&I(!1)}},[v,b,o,f,d,w,i,S,t,n,e,c,p,s,m,a,l]),_=y(A);return _.current=A,{isRefining:S,lastUsedModel:x,handleRefine:A,handleRefineRef:_,invalidateRefinement:D}}function Es(e,t,n,o){return h(i=>{if(i){if(e&&typeof e.updateText=="function")try{e.updateText(s=>fe(s,i)),e.focus?.(),n("Inserted into Composer!"),o("Inserted into Composer!");return}catch{}if(t&&typeof t.toCompose=="function"){t.toCompose({initialPrompt:i,focusPrompt:!0}),n("Opened in New Thread Composer!"),o("Opened in New Thread Composer!");return}ae(i).then(s=>{o(s?"No active composer \u2014 copied prompt to clipboard.":"Composer focus unavailable.",3e3)})}},[e,n,o,t])}function Po(e){let[t,n]=g(!1),o=N(()=>e.outputText&&t?rt(e.inputText,e.outputText):[],[e.inputText,e.outputText,t]),i=Cs(e),s=Rs(e),d=Es(e.composer,e.navigate,e.flashInsertNotice,e.flashStatusNotice),a=h(()=>{e.inputText&&(i.invalidateRefinement(),e.setInputText(""),e.updateDraftHistoryId(null),e.flashStatusNotice("Draft cleared."))},[e.flashStatusNotice,e.inputText,e.setInputText,e.updateDraftHistoryId,i.invalidateRefinement]),l=h(()=>{e.outputText&&(i.invalidateRefinement(),e.setOutputText(""),n(!1),e.updateResultHistoryId(null),e.flashStatusNotice("Result cleared."))},[e.flashStatusNotice,e.outputText,e.setOutputText,e.updateResultHistoryId,i.invalidateRefinement]),c=h(()=>{e.outputText&&(i.invalidateRefinement(),e.setInputText(e.outputText),e.updateDraftHistoryId(e.resultHistoryIdRef.current),e.setOutputText(""),e.updateResultHistoryId(null),n(!1),e.flashStatusNotice("Refined output moved to input draft."))},[e.flashStatusNotice,e.outputText,e.resultHistoryIdRef,e.setInputText,e.setOutputText,e.updateDraftHistoryId,e.updateResultHistoryId,i.invalidateRefinement]),p=h(m=>{i.invalidateRefinement(),e.updateDraftHistoryId(null),e.updateResultHistoryId(null),e.setInputText(m.rawText),e.setOutputText(m.kind==="refinement"||m.outputText!==m.rawText?m.outputText:""),(m.kind==="refinement"||m.presetId||m.targetLanguage||m.customPrompt)&&(e.setSelectedPresetId(Ts(m)),m.tone&&Q.some(f=>f.id===m.tone)&&e.setSelectedToneId(m.tone),m.targetLanguage&&e.setTargetLanguage(de(m.targetLanguage)?.code??ve),e.setCustomPrompt(m.customPrompt??"")),n(!1),e.setPendingLoadEntry(null),e.setSettingsOpen(!1),e.setActiveTab("studio"),e.flashStatusNotice("Loaded entry into Studio.")},[e.flashStatusNotice,e.setActiveTab,e.setCustomPrompt,e.setInputText,e.setOutputText,e.setPendingLoadEntry,e.setSelectedPresetId,e.setSelectedToneId,e.setSettingsOpen,e.setTargetLanguage,e.updateDraftHistoryId,e.updateResultHistoryId,i.invalidateRefinement]);return{isRefining:i.isRefining,lastUsedModel:i.lastUsedModel,showDiff:t,setShowDiff:n,isCopiedInput:s.isCopiedInput,isCopiedOutput:s.isCopiedOutput,diffTokens:o,handleRefine:i.handleRefine,handleRefineRef:i.handleRefineRef,handlePasteInput:s.handlePasteInput,handleCopyInput:s.handleCopyInput,handleCopyOutput:s.handleCopyOutput,handleClearDraft:a,handleClearResult:l,handleReplaceInput:c,insertTextIntoComposer:d,applyHistoryEntryToStudio:p}}function As(e,t,n){let o=e||{};typeof o.sttProvider=="string"&&o.sttProvider&&t.setSttProvider(o.sttProvider),typeof o.sttModel=="string"&&t.setSttModel(o.sttModel),typeof o.llmProvider=="string"&&o.llmProvider&&o.llmProvider!=="none"?n({providerId:o.llmProvider,modelId:typeof o.llmModel=="string"&&o.llmModel?o.llmModel:void 0}):o.llmProvider==="none"&&n(null),e&&typeof e=="object"&&t.updateAudioPrefsIfChanged(be(o))}function Do(e){let[t,n]=g(null),o=y(!0),i=y(0),s=y(0),d=y(e.rpc);d.current=e.rpc;let a=y(e);a.current=e;let l=h(m=>{m&&(m.llmProvider&&a.current.setAutoCleanupEnabled(m.llmProvider!=="none"),m.sttProvider&&a.current.setSttProvider(m.sttProvider),typeof m.sttKeyConfigured=="boolean"&&a.current.setSttKeyConfigured(m.sttKeyConfigured),a.current.setAvailableSttProviders(We(m)))},[]),c=h(()=>{let m=++i.current;d.current.call(pe).then(f=>{o.current&&i.current===m&&l(f)}).catch(f=>{!o.current||i.current!==m||(console.warn(`[DraftStudio] ${pe} failed:`,f),a.current.onErrorNotice?.("Could not refresh Draft Studio status."))})},[l]),p=h(()=>{let m=++s.current;d.current.call(me).then(f=>{!o.current||s.current!==m||As(f,a.current,n)}).catch(f=>{!o.current||s.current!==m||(console.warn(`[DraftStudio] ${me} failed:`,f),a.current.onErrorNotice?.("Could not load Draft Studio settings."))})},[]);return T(()=>(o.current=!0,c(),p(),()=>{o.current=!1,i.current++,s.current++}),[p,c]),{mountedRef:o,savedLlmSettings:t,refreshStatus:c,loadStudioSettings:p}}async function Ps(e,t,n,o){let i=await e.stop();if(!o.isCurrentOp())return;V("stop",n);let s=await Xe(o.rpcRef.current,i);if(!o.isCurrentOp())return;let d=await o.rpcRef.current.call(ze,{audio:s.base64,mimeType:s.mimeType,transcriptionOnly:!0,source:"studio",...o.projectId?{projectId:o.projectId}:{},...o.activeThreadId?{threadId:o.activeThreadId}:{},...typeof t=="number"?{audioDurationMs:t}:{},...o.draftHistoryIdRef.current?{historyEntryId:o.draftHistoryIdRef.current}:{}});o.isCurrentOp()&&(d.ok&&d.status==="ok"?(V("complete",n),d.historyEntryId&&o.updateDraftHistoryId(d.historyEntryId),o.setInputText(a=>fe(a,d.text)),o.setDictationError(null)):d.ok&&d.status==="no-speech"?o.flashStatusNotice("No speech detected. Try speaking closer to the microphone.",4e3):d.ok||(V("error",n),o.flashStatusNotice(d.message,4e3),o.setDictationError(d.message),d.code==="MISSING_KEY"&&(o.setSttKeyConfigured(!1),o.refreshStatus())))}function Ds(e,t,n){let o=y(null),i=y(null),s=h(()=>{o.current&&(clearInterval(o.current),o.current=null),i.current&&(clearInterval(i.current),i.current=null)},[]),d=h(()=>{s(),o.current=setInterval(()=>t(a=>a+1),1e3),i.current=setInterval(()=>{e.current&&n(e.current.getAudioLevel?.()??null)},100)},[e,s,n,t]);return{clearStudioTimers:s,startStudioTimers:d}}function ks({rpcRef:e,setSttProvider:t,setSttModel:n,setDictationError:o,refreshStatus:i,flashStatusNotice:s}){let d=h(l=>{t(l),o(null),e.current.call(re,{sttProvider:l}).then(()=>i()).catch(()=>s("Could not update speech provider setting."))},[s,i,e,o,t]),a=h(l=>{n(l),e.current.call(re,{sttModel:l}).catch(()=>s("Could not update speech model setting."))},[s,e,n]);return{handleSttProviderChange:d,handleSttModelChange:a}}function ko({rpc:e,mountedRef:t,projectId:n,activeThreadId:o,sttProvider:i,setSttProvider:s,setSttModel:d,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:c,refreshStatus:p,flashStatusNotice:m,startSession:f=ue}){let[b,v]=g(!0),[w,S]=g(["system"]),[I,x]=g(null),[P,E]=g(!1),[D,A]=g(!1),[_,z]=g(!1),[G,M]=g(0),[B,$]=g(null),[X,C]=g(()=>ge()),L=y(X);L.current=X;let W=y(null),te=y(null),ne=y(!1),he=y(0),He=y(n);He.current=n;let ct=y(e);ct.current=e;let{clearStudioTimers:ye,startStudioTimers:qt}=Ds(W,M,$),Kt=ks({rpcRef:ct,setSttProvider:s,setSttModel:d,setDictationError:x,refreshStatus:p,flashStatusNotice:m}),No=h(O=>{C(H=>H.micDeviceId===O.micDeviceId&&H.micLabel===O.micLabel&&H.soundCuesEnabled===O.soundCuesEnabled&&H.soundCuesVolume===O.soundCuesVolume?H:O)},[]);T(()=>()=>{he.current++,ne.current=!1,te.current=null,ye(),W.current&&(W.current.cancel(),W.current=null),t.current&&(E(!1),A(!1),z(!1),$(null))},[ye,t,n]);let je=h((O,H)=>()=>t.current&&he.current===O&&He.current===H,[t]),Fe=h(async O=>{let H=He.current,ut=++he.current,Ae=je(ut,H);A(!1),$(null),ye();let J=W.current;W.current=null;let q=te.current;te.current=null;let xe=q!==null?Math.max(0,Date.now()-q):void 0;if(J){z(!0);try{await Ps(J,xe,O,{rpcRef:ct,isCurrentOp:Ae,projectId:H,activeThreadId:o,draftHistoryIdRef:a,updateDraftHistoryId:l,setInputText:c,setDictationError:x,setSttKeyConfigured:v,refreshStatus:p,flashStatusNotice:m})}catch(Pe){if(!Ae())return;V("error",O),m(Pe instanceof Error?Pe.message:"Transcription failed.")}finally{Ae()&&z(!1)}}},[o,ye,a,m,je,p,c,l]),Zt=h(async(O,H)=>{if(x(null),ee(i)&&!b){V("error",H);let q=i==="openai"?"OpenAI":"Google Gemini";x(`API key required for direct ${q} speech-to-text. Switch to System (Zana Voice) below to dictate using host voice.`),m(`API key required for ${q}. Switch to System (Zana Voice) to dictate thoughts.`);return}let ut=He.current,Ae=++he.current,J=je(Ae,ut);ne.current=!0,E(!0);try{let q=V("start",H);if(q&&(await q,!J()))return;let xe=await(O.micDeviceId!==F?f({deviceId:O.micDeviceId}):f());if(!J()){xe.cancel();return}xe.onError=Pe=>{J()&&(W.current=null,te.current=null,A(!1),$(null),ye(),V("error",H),x(Pe.message),m(Pe.message))},xe.onAutoStop=()=>{J()&&(m("Recording limit reached. Transcribing captured audio."),Fe(H))},W.current=xe,te.current=Date.now(),A(!0),M(0),qt()}catch(q){if(!J())return;V("error",H),m(q instanceof Error?q.message:"Microphone access denied.")}finally{J()&&(ne.current=!1,E(!1))}},[ye,m,je,f,qt,Fe,b,i]),_o=h(async()=>{if(ne.current||_)return;let O=L.current,H={enabled:O.soundCuesEnabled,volume:O.soundCuesVolume};D?await Fe(H):await Zt(O,H)},[D,_,Zt,Fe]),Xt=N(()=>{let O=new Set(w);return O.add("system"),Lt.filter(H=>O.has(H.id))},[w]);return{sttKeyConfigured:b,setSttKeyConfigured:v,availableSttProviders:w,setAvailableSttProviders:S,visibleSttOptions:Xt,isCurrentSttAvailable:Xt.some(O=>O.id===i),dictationError:I,setDictationError:x,isStarting:P,isRecording:D,isTranscribing:_,recordingSeconds:G,audioLevel:B,updateAudioPrefsIfChanged:No,handleToggleDictation:_o,handleSttProviderChange:Kt.handleSttProviderChange,handleSttModelChange:Kt.handleSttModelChange}}function Mo({focusWindow:e,bringBack:t}){return Z(),u("div",{className:"ds-container","data-testid":"ds-detached-placeholder",children:[r("style",{children:_e}),r("div",{className:"ds-empty-state",children:u("div",{className:"ds-empty-card",children:[r("div",{className:"ds-empty-icon",children:r(at,{})}),r("div",{style:{fontSize:14,fontWeight:600},children:"Draft Studio is open in its own window"}),r("div",{style:{fontSize:12,color:"var(--ds-text-muted)"},children:"Focus the floating window or bring Draft Studio back to this project tab."}),u("div",{style:{display:"flex",gap:8,marginTop:4},children:[r("button",{type:"button",className:"ds-btn ds-btn-primary",onClick:e,children:"Focus Window"}),r("button",{type:"button",className:"ds-btn",onClick:t,children:"Bring Back"})]})]})})]})}function Ms(e){let t=tn();return t||(e&&e.replace(/^\/+/,"").toLowerCase()===Se?"history":"studio")}function Ns(e){let[t,n]=g(()=>Ms(e)),[o,i]=g(!1),[s,d]=g(null);return T(()=>{e&&e.replace(/^\/+/,"").toLowerCase()===Se&&(i(!1),n("history"))},[e]),T(()=>nn(a=>{i(!1),n(a)}),[]),{activeTab:t,setActiveTab:n,settingsOpen:o,setSettingsOpen:i,pendingLoadEntry:s,setPendingLoadEntry:d}}function _s(e){let t=yn(e.pluginId),n=hn(),o=Ie(),i=Te(),s=qe(),d=Re(),a=Ne(o?.scope,i).threadId,l=Ns(e.subPath),c=Ao(),[p,m]=g(!1),f=wo(e.projectId,p),b=y(null),v=y(null),w=h(()=>{b.current?.focus()},[]),S=y({setAutoCleanupEnabled:A=>{},setSttKeyConfigured:A=>{},setAvailableSttProviders:A=>{},updateAudioPrefsIfChanged:A=>{},refreshStatus:()=>{}}),I=Do({rpc:t,setAutoCleanupEnabled:A=>S.current.setAutoCleanupEnabled(A),setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,setSttKeyConfigured:A=>S.current.setSttKeyConfigured(A),setAvailableSttProviders:A=>S.current.setAvailableSttProviders(A),updateAudioPrefsIfChanged:A=>S.current.updateAudioPrefsIfChanged(A),onErrorNotice:A=>c.flashStatusNotice(A)}),x=Eo({rpc:t,mountedRef:I.mountedRef,composerProviderId:o?.providerId,composerFamilyId:o?.familyId,selectedProviderId:f.selectedProviderId,setSelectedProviderId:f.setSelectedProviderId,selectedModelId:f.selectedModelId,setSelectedModelId:f.setSelectedModelId,userManuallySelectedModel:f.userManuallySelectedModel,onManualModelSelect:f.markUserManuallySelected,savedLlmSettings:I.savedLlmSettings,onModelsRealtimeRefresh:I.refreshStatus,onErrorNotice:A=>c.flashStatusNotice(A)}),P=ko({rpc:t,mountedRef:I.mountedRef,projectId:e.projectId,activeThreadId:a,sttProvider:f.sttProvider,setSttProvider:f.setSttProvider,setSttModel:f.setSttModel,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,setInputText:f.setInputText,refreshStatus:I.refreshStatus,flashStatusNotice:c.flashStatusNotice,startSession:e.startSession});S.current.setAutoCleanupEnabled=x.setAutoCleanupEnabled,S.current.setSttKeyConfigured=P.setSttKeyConfigured,S.current.setAvailableSttProviders=P.setAvailableSttProviders,S.current.updateAudioPrefsIfChanged=P.updateAudioPrefsIfChanged,S.current.refreshStatus=I.refreshStatus;let E=Po({rpc:t,mountedRef:I.mountedRef,composer:n,navigate:s,projectId:e.projectId,activeThreadId:a,inputText:f.inputText,setInputText:f.setInputText,outputText:f.outputText,setOutputText:f.setOutputText,draftHistoryIdRef:f.draftHistoryIdRef,updateDraftHistoryId:f.updateDraftHistoryId,resultHistoryIdRef:f.resultHistoryIdRef,updateResultHistoryId:f.updateResultHistoryId,selectedPresetId:f.selectedPresetId,setSelectedPresetId:f.setSelectedPresetId,selectedToneId:f.selectedToneId,setSelectedToneId:f.setSelectedToneId,targetLanguage:f.targetLanguage,setTargetLanguage:f.setTargetLanguage,customPrompt:f.customPrompt,setCustomPrompt:f.setCustomPrompt,activeProvider:x.activeProvider,activeModelId:x.activeModel?.id,setSettingsOpen:l.setSettingsOpen,setActiveTab:l.setActiveTab,setPendingLoadEntry:l.setPendingLoadEntry,flashStatusNotice:c.flashStatusNotice,flashInsertNotice:c.flashInsertNotice,onPasteUnavailable:w}),D=P.isStarting||P.isRecording||P.isTranscribing||E.isRefining;return T(()=>{m(D)},[D]),T(()=>{x.loadAvailableModels()},[x.loadAvailableModels]),{rpc:t,visibility:d,nav:l,notices:c,draft:f,sync:I,models:x,voice:P,actions:E,draftInputRef:b,customPromptInputRef:v}}function Yt(e){Z();let t=_s(e),[n,o]=g(!1),[i,s]=g(null),d=nt({onCopied:()=>t.notices.flashStatusNotice("Selected text copied to clipboard!"),onCopyFailed:()=>t.notices.flashStatusNotice("Failed to copy to clipboard.",3e3)}),a=h(()=>{t.nav.setSettingsOpen(!1),t.voice.updateAudioPrefsIfChanged(ge()),t.sync.loadStudioSettings(),t.sync.refreshStatus(),t.models.loadAvailableModels()},[t.models,t.nav,t.sync,t.voice]),l=h(v=>{if(!(v.ctrlKey||v.metaKey))return;let w=v.key.toLowerCase();w==="k"?(v.preventDefault(),t.nav.setSettingsOpen(!1),t.nav.setActiveTab("studio"),t.draft.setSelectedPresetId(R.custom),setTimeout(()=>t.customPromptInputRef.current?.focus(),0)):w==="enter"&&!t.nav.settingsOpen&&t.nav.activeTab==="studio"&&(v.preventDefault(),t.actions.handleRefineRef.current())},[t.actions.handleRefineRef,t.customPromptInputRef,t.draft,t.nav]);if(e.projectId&&!t.visibility.showInProjects)return r(Jn,{pluginId:e.pluginId,headerActions:e.headerActions,reenablingProjectTab:n,reenableError:i,onReenable:()=>{e.pluginId&&(o(!0),s(null),Ke(e.pluginId,{showInProjects:!0}).catch(v=>s(v instanceof Error?v.message:"Could not update plugin settings.")).finally(()=>o(!1)))}});let{activeProvider:c,activeModel:p,providerOptions:m}=t.models,f=Q.find(v=>v.id===t.draft.selectedToneId)?.label??t.draft.selectedToneId,b=!!(!t.actions.isRefining&&t.draft.inputText.trim()&&p&&(t.draft.selectedPresetId!==R.custom||t.draft.customPrompt.trim()));return u("div",{className:"ds-container",onKeyDown:l,children:[r("style",{children:_e}),r(Zn,{projectId:e.projectId,settingsOpen:t.nav.settingsOpen,activeTab:t.nav.activeTab,headerActions:e.headerActions,onSelectTab:v=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen&&a(),t.nav.setActiveTab(v)},onToggleSettings:()=>{t.nav.setPendingLoadEntry(null),d.closeMenu(),t.nav.settingsOpen?a():t.nav.setSettingsOpen(!0)}}),t.nav.pendingLoadEntry?r(Xn,{onCancel:()=>t.nav.setPendingLoadEntry(null),onConfirm:()=>t.actions.applyHistoryEntryToStudio(t.nav.pendingLoadEntry)}):null,t.nav.settingsOpen?r(So,{rpc:t.rpc,pluginId:e.pluginId,onBack:a}):t.nav.activeTab==="history"?u("div",{className:"ds-history-tab-panel",children:[r(zn,{rpc:t.rpc,projectId:e.projectId,onLoadIntoStudio:v=>{t.draft.inputText.trim()||t.draft.outputText.trim()?t.nav.setPendingLoadEntry(v):t.actions.applyHistoryEntryToStudio(v)},onInsertIntoComposer:t.actions.insertTextIntoComposer,onOpenSettings:()=>t.nav.setSettingsOpen(!0),onStatusNotice:t.notices.flashStatusNotice}),r(Ft,{className:"ds-panel-foot ds-history-foot",insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice})]}):u("div",{className:"ds-studio-workspace",children:[u("main",{className:"ds-stage",children:[r(eo,{dictationError:t.voice.dictationError,showMissingKeyBanner:!!(ee(t.draft.sttProvider)&&!t.voice.sttKeyConfigured&&!t.voice.dictationError),modelErrorMessage:c?.error||t.models.modelsLoadError,sttProvider:t.draft.sttProvider,onSwitchToSystemStt:()=>t.voice.handleSttProviderChange("system")}),r(to,{inputText:t.draft.inputText,isCopiedInput:t.actions.isCopiedInput,textareaRef:t.draftInputRef,onChange:t.draft.setInputText,onPaste:()=>void t.actions.handlePasteInput(),onCopy:()=>void t.actions.handleCopyInput(),onClear:t.actions.handleClearDraft,onContextMenu:d.handleContextMenu}),r("div",{className:"ds-pipeline-bridge","aria-hidden":"true",children:r("span",{className:"ds-pipeline-chip",children:_t(t.draft.selectedPresetId,f,t.draft.targetLanguage)})}),r(no,{outputText:t.draft.outputText,showDiff:t.actions.showDiff,diffTokens:t.actions.diffTokens,isCopiedOutput:t.actions.isCopiedOutput,insertNotice:t.notices.insertNotice,statusNotice:t.notices.statusNotice,lastUsedModel:t.actions.lastUsedModel,onSetShowDiff:t.actions.setShowDiff,onReplaceInput:t.actions.handleReplaceInput,onCopy:()=>void t.actions.handleCopyOutput(),onClear:t.actions.handleClearResult,onChange:t.draft.setOutputText,onContextMenu:d.handleContextMenu})]}),r(Qn,{sttProvider:t.draft.sttProvider,sttModel:t.draft.sttModel,sttKeyConfigured:t.voice.sttKeyConfigured,visibleSttOptions:t.voice.visibleSttOptions,isCurrentSttAvailable:t.voice.isCurrentSttAvailable,isStarting:t.voice.isStarting,isRecording:t.voice.isRecording,isTranscribing:t.voice.isTranscribing,recordingSeconds:t.voice.recordingSeconds,audioLevel:t.voice.audioLevel,onToggleDictation:()=>void t.voice.handleToggleDictation(),onSttProviderChange:t.voice.handleSttProviderChange,onSttModelChange:t.voice.handleSttModelChange,selectedPresetId:t.draft.selectedPresetId,selectedToneId:t.draft.selectedToneId,targetLanguage:t.draft.targetLanguage,customPrompt:t.draft.customPrompt,customPromptInputRef:t.customPromptInputRef,isRefining:t.actions.isRefining,canRefine:b,onSelectPreset:t.draft.setSelectedPresetId,onSelectTone:t.draft.setSelectedToneId,onTargetLanguageChange:t.draft.setTargetLanguage,onCustomPromptChange:t.draft.setCustomPrompt,providerOptions:m,selectedGroupedModelValue:c&&p?Oe(c.id,p.key||p.id):"",hasAnyModels:m.some(v=>v.models.length>0),isLoadingModels:t.models.isLoadingModels,lastUsedModel:t.actions.lastUsedModel,autoCleanupEnabled:t.models.autoCleanupEnabled,activeModelSummary:p?p.label||p.id:c?.displayName??"",onModelChange:t.models.handleGroupedModelChange,onRefreshModels:()=>t.models.loadAvailableModels({refresh:!0}),onToggleAutoCleanup:t.models.handleToggleAutoCleanup,onRefine:()=>void t.actions.handleRefine(),onInsertIntoComposer:()=>t.actions.insertTextIntoComposer(t.draft.outputText||t.draft.inputText),hasInputOrOutput:!!(t.draft.inputText||t.draft.outputText),hasOutput:!!t.draft.outputText})]}),r(ot,{menu:d.menu,menuRef:d.menuRef,onCopy:()=>void d.handleCopySelection()})]})}var Kc=en(e=>{Z(),e.composer.customize({id:"draft-studio-mic",actions:[{id:"draft-studio-mic",component:An}]}),e.slots.navPanel?.({id:ie,title:"Draft Studio",icon:"Sparkles",path:ie,component:Yt}),e.slots.projectTab?.({id:Ye,label:"Draft Studio",icon:"Sparkles",order:50,global:!1,header:"custom",detachable:!0,component:Yt,detachedPlaceholder:Mo}),e.slots.settingsSection?.({id:"draft-studio-visibility",title:"Where Draft Studio Appears",description:"Choose whether Draft Studio appears inside projects and in chat composers.",component:lt}),e.slots.commandPaletteAction?.({id:"open-draft-studio",title:"Draft Studio: Open Canvas",isAvailable:()=>!0,run:t=>{if(yt("studio"),typeof t.toPluginPanel=="function"){t.toPluginPanel(ie);return}t.navigate?.(`/${ie}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-history",title:"Draft Studio: Open History",isAvailable:()=>!0,run:t=>{if(yt("history"),typeof t.toPluginPanel=="function"){t.toPluginPanel(ie,{subPath:Se});return}t.navigate?.(`/${ie}/${Se}`)}}),e.slots.commandPaletteAction?.({id:"open-draft-studio-project",title:"Draft Studio: Open in This Project",isAvailable:t=>!!t.projectId,run:t=>{t.projectId&&typeof t.toProject=="function"&&t.toProject(t.projectId,{tabId:Ye})}})});export{ie as DRAFT_STUDIO_PANEL_PATH,Ye as DRAFT_STUDIO_PROJECT_TAB_ID,Kc as default};
