import * as SplashScreen from 'expo-splash-screen';
import React,{useEffect,useState} from 'react'
import {Alert,Image,KeyboardAvoidingView,Linking,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View,ActivityIndicator,Animated,RefreshControl} from 'react-native'
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context'
import {MaterialCommunityIcons as Icon} from '@expo/vector-icons'
import * as Location from 'expo-location'
import * as DocumentPicker from 'expo-document-picker'
import {StatusBar} from 'expo-status-bar'
import {supabase} from './lib/supabase'
import {ForgotPassword} from './lib/reset'
import {AdminHome} from './lib/admin'
import {Policies} from './lib/policies'
import {Wallet} from './lib/wallet'
import {DialogHost} from './lib/dialog'

const C={dark:'#063B30',primary:'#0E8A4F',accent:'#3DD68C',bg:'#F6F8F7',card:'#FFFFFF',text:'#10201B',muted:'#66756F',line:'#E4EBE8'}

const services=[['💧','Plumbing'],['⚡','Electrician'],['❄️','AC Repair'],['🧹','Cleaning'],['🎨','Painting'],['🪚','Carpenter'],['🧱','Construction'],['🔧','Appliance']]
const look:any={'Plumbing':['pipe-wrench','#2F7DE1','#E6F0FD'],'Electrician':['lightning-bolt','#E59A00','#FFF4D6'],'AC Repair':['snowflake','#1499B8','#DFF5FA'],'Cleaning':['broom','#0E8A4F','#E1F5EA'],'Painting':['format-paint','#D9467A','#FDE8F0'],'Carpenter':['hand-saw','#8B5A2B','#F5EADF'],'Construction':['wall','#C2562B','#FBE9E2'],'Appliance':['washing-machine','#7452C9','#EFE9FC']}
const idTypes=[['voter_id','Voter ID'],['driving_licence','Driving licence'],['pan','PAN card'],['masked_aadhaar','Masked Aadhaar']]
type Role='customer'|'professional'|'admin'

function Tile({name,size=56}:{name:string,size?:number}){const [icon,color,bg]=look[name]||['tools',C.primary,'#E1F5EA'];return <View style={{width:size,height:size,borderRadius:16,backgroundColor:bg,alignItems:'center',justifyContent:'center'}}><Icon name={icon} size={size*0.5} color={color}/></View>}

function Input({icon,right,...props}:any){return <View style={s.field}>{icon&&<Icon name={icon} size={20} color={C.muted}/>}<TextInput style={s.fieldText} placeholderTextColor={C.muted} {...props}/>{right}</View>}

// Soft entrance used whenever a screen changes.
function Fade({children}:any){const [v]=useState(()=>new Animated.Value(0));useEffect(()=>{Animated.timing(v,{toValue:1,duration:220,useNativeDriver:true}).start()},[]);return <Animated.View style={{opacity:v,transform:[{translateY:v.interpolate({inputRange:[0,1],outputRange:[10,0]})}]}}>{children}</Animated.View>}
const Spinner=()=><ActivityIndicator size="large" color={C.primary} style={{marginTop:40}}/>

// Pull down to reload: bumping "tick" rebuilds the visible screen with fresh data.
function usePull(){const [tick,setTick]=useState(0),[pulling,setPulling]=useState(false);const pull=()=>{setPulling(true);setTick((t:number)=>t+1);setTimeout(()=>setPulling(false),700)};return {tick,pulling,pull}}

function Nav({tab,setTab,items}:any){return <View style={s.nav}>{items.map(([name,icon]:any)=><TouchableOpacity key={name} style={s.navItem} onPress={()=>setTab(name)}><Icon name={tab===name?icon:`${icon}-outline`} size={24} color={tab===name?C.primary:C.muted}/><Text style={[s.navText,tab===name&&s.active]}>{name}</Text></TouchableOpacity>)}</View>}

export default function App(){return <SafeAreaProvider><Root/><DialogHost/></SafeAreaProvider>}

function Root(){
 useEffect(()=>{SplashScreen.hideAsync().catch(()=>{})},[])
 const [session,setSession]=useState<any>(undefined),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[authRole,setAuthRole]=useState<'customer'|'professional'>('customer'),[role,setRole]=useState<Role|null>(null),[tab,setTab]=useState('Home'),[loading,setLoading]=useState(false)
 useEffect(()=>{supabase.auth.getSession().then(({data})=>setSession(data.session)).catch(()=>setSession(null));const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>{setSession(s);if(!s)setRole(null)});return()=>subscription.unsubscribe()},[])
 useEffect(()=>{if(session)loadRole()},[session])
 async function loadRole(){if(!session?.user?.id)return;const {data,error}=await supabase.from('profiles').select('role').eq('id',session.user.id).single();if(error){console.log('Profile error:',error.message);setRole(r=>r||'customer');return}const r=(data?.role||'customer') as Role;setRole(r);setTab(r==='professional'?'Jobs':r==='admin'?'Admin':'Home')}
 async function auth(signup=false,details:any={},onDone?:()=>void){if(!email.trim()||!password)return Alert.alert('Account','Enter your email and password.');setLoading(true);const r=signup?await supabase.auth.signUp({email:email.trim(),password,options:{data:{role:authRole,...details},emailRedirectTo:'nestfix://'}}):await supabase.auth.signInWithPassword({email:email.trim(),password});setLoading(false);if(r.error)Alert.alert('Account',r.error.message);else if(signup){if(!(r.data as any)?.session){onDone?.();Alert.alert('Check your email','Open the link we sent to '+email.trim()+', then sign in.')}}}
 if(session===undefined||(session&&!role))return <Loading/>
 if(!session)return <Auth email={email} setEmail={setEmail} password={password} setPassword={setPassword} authRole={authRole} setAuthRole={setAuthRole} loading={loading} auth={auth}/>
 if(role==='professional')return <ProfessionalApp session={session} tab={tab} setTab={setTab}/>
 if(role==='admin')return <AdminApp session={session} tab={tab} setTab={setTab}/>
 return <CustomerApp session={session} tab={tab} setTab={setTab}/>
}

function Loading(){return <View style={s.loading}><StatusBar style="light"/><Text style={s.wordmark}>Next<Text style={{color:C.accent}}>Fix</Text></Text><Text style={s.tagline}>Your Home. Our Priority.</Text></View>}

function Auth(p:any){
 const [mode,setMode]=useState<'welcome'|'signin'|'signup'>('welcome'),[show,setShow]=useState(false),[name,setName]=useState(''),[phone,setPhone]=useState(''),[again,setAgain]=useState('')
 const pro=p.authRole==='professional'
 function create(){if(name.trim().length<2)return Alert.alert('Your name','Enter your full name.');if(!/^[0-9]{10}$/.test(phone.trim()))return Alert.alert('Mobile number','Enter a 10 digit mobile number.');if(!/^\S+@\S+\.\S+$/.test(p.email.trim()))return Alert.alert('Email','Enter a valid email address.');if(p.password.length<8)return Alert.alert('Password','Use at least 8 characters.');if(p.password!==again)return Alert.alert('Password','The two passwords do not match.');p.auth(true,{full_name:name.trim(),phone:phone.trim()},()=>{setAgain('');setMode('signin')})}
 const eye=<TouchableOpacity onPress={()=>setShow(!show)}><Icon name={show?'eye-off-outline':'eye-outline'} size={22} color={C.muted}/></TouchableOpacity>
 const roleSwitch=<View style={s.switch}>{(['customer','professional'] as const).map(r=><TouchableOpacity key={r} style={[s.switchBtn,p.authRole===r&&s.switchOn]} onPress={()=>p.setAuthRole(r)}><Text style={[s.switchText,p.authRole===r&&{color:'#fff'}]}>{r==='customer'?'I need a service':'I want to work'}</Text></TouchableOpacity>)}</View>
 return <SafeAreaView style={s.authScreen}><StatusBar style="light"/><KeyboardAvoidingView behavior="padding" style={{flex:1}}><ScrollView contentContainerStyle={{flexGrow:1}} keyboardShouldPersistTaps="handled">
  <View style={s.authTop}><View><Icon name="home-outline" size={84} color="#fff"/><Icon name="wrench" size={30} color={C.accent} style={{position:'absolute',left:27,top:34}}/></View><Text style={s.wordmark}>Next<Text style={{color:C.accent}}>Fix</Text></Text><Text style={s.tagline}>Your Home. Our Priority.</Text></View>
  <View style={s.authCard}><Fade key={mode}>
  {mode==='welcome'&&<><Text style={s.title}>Welcome</Text><Text style={s.muted}>Book home services, or earn as a NextFix professional.</Text>
   <TouchableOpacity style={s.btn} onPress={()=>setMode('signup')}><Text style={s.btnText}>Create new account</Text></TouchableOpacity>
   <TouchableOpacity style={s.secondary} onPress={()=>setMode('signin')}><Text style={s.secondaryText}>I already have an account</Text></TouchableOpacity>
   <Policies signup/></>}
  {mode==='signin'&&<><Text style={s.title}>Sign in</Text>
   <Input icon="email-outline" placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={p.email} onChangeText={p.setEmail}/>
   <Input icon="lock-outline" placeholder="Password" secureTextEntry={!show} autoCapitalize="none" value={p.password} onChangeText={p.setPassword} right={eye}/>
   <TouchableOpacity style={s.btn} disabled={p.loading} onPress={()=>p.auth(false)}><Text style={s.btnText}>{p.loading?'Please wait…':'Sign in'}</Text></TouchableOpacity>
   <ForgotPassword email={p.email}/>
   <TouchableOpacity style={s.secondary} onPress={()=>setMode('signup')}><Text style={s.secondaryText}>New here? Create account</Text></TouchableOpacity>
   <Policies signup/></>}
  {mode==='signup'&&<><Text style={s.title}>Create account</Text>{roleSwitch}
   <Input icon="account-outline" placeholder="Full name" value={name} onChangeText={setName}/>
   <Input icon="phone-outline" placeholder="10 digit mobile number" keyboardType="phone-pad" maxLength={10} value={phone} onChangeText={setPhone}/>
   <Input icon="email-outline" placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={p.email} onChangeText={p.setEmail}/>
   <Input icon="lock-outline" placeholder="Password, 8 or more characters" secureTextEntry={!show} autoCapitalize="none" value={p.password} onChangeText={p.setPassword} right={eye}/>
   <Input icon="lock-check-outline" placeholder="Type the password again" secureTextEntry={!show} autoCapitalize="none" value={again} onChangeText={setAgain}/>
   {pro&&<Text style={s.offerNote}>After signing in, add your work details and ID for approval.</Text>}
   <Policies worker={pro} signup/>
   <TouchableOpacity style={s.btn} disabled={p.loading} onPress={create}><Text style={s.btnText}>{p.loading?'Please wait…':'Create account'}</Text></TouchableOpacity>
   <TouchableOpacity style={s.secondary} onPress={()=>setMode('signin')}><Text style={s.secondaryText}>I already have an account</Text></TouchableOpacity></>}
  </Fade></View>
 </ScrollView></KeyboardAvoidingView></SafeAreaView>}

let sendingNow=false
function CustomerApp({session,tab,setTab}:any){
 const [sending,setSending]=useState(false)
 const {tick,pulling,pull}=usePull()
 useEffect(()=>{if(tick){loadPrices();loadOffer()}},[tick])
 const [problem,setProblem]=useState(''),[address,setAddress]=useState(''),[selectedService,setSelectedService]=useState(''),[pros,setPros]=useState<any[]>([]),[selectedPro,setSelectedPro]=useState<any>(null),[coords,setCoords]=useState<any>(null),[search,setSearch]=useState(''),[editAddress,setEditAddress]=useState(false),[showAll,setShowAll]=useState(false),[popular,setPopular]=useState<any[]>([]),[offer,setOffer]=useState<any>(null),[hideOffer,setHideOffer]=useState(false)
 useEffect(()=>{setupCustomer()},[])
 useEffect(()=>{if(tab==='Home')loadPrices()},[tab])
 useEffect(()=>{loadOffer()},[tab])
 async function loadOffer(){const {count,error}=await supabase.from('bookings').select('id',{count:'exact',head:true}).eq('customer_id',session.user.id).neq('status','cancelled');if(error||count!==0)return setOffer(null);const {data}=await supabase.from('app_offers').select('title,message,terms').eq('id',1).eq('active',true).maybeSingle();setOffer(data||null)}
 async function loadPrices(){const {data,error}=await supabase.from('service_prices').select('name,service,price').eq('active',true).order('id');if(error)console.log('Prices error:',error.message);else setPopular(data||[])}
 async function setupCustomer(){if(!session?.user?.id)return;const {data}=await supabase.from('customer_locations').select('*').eq('user_id',session.user.id).maybeSingle();if(data?.address)setAddress(data.address);try{const p=await Location.requestForegroundPermissionsAsync();if(p.status!=='granted')return;const l=await Location.getCurrentPositionAsync({});setCoords(l.coords);let found=data?.address||'';if(!found){const [g]=await Location.reverseGeocodeAsync(l.coords);found=g?.formattedAddress||[g?.name,g?.street,g?.district,g?.city,g?.postalCode].filter(Boolean).join(', ');setAddress((a:string)=>a||found)}await supabase.from('customer_locations').upsert({user_id:session.user.id,latitude:l.coords.latitude,longitude:l.coords.longitude,address:found||null,updated_at:new Date().toISOString()},{onConflict:'user_id'})}catch(e){console.log('Location error:',e)}}
 async function request(service:string,job=''){setSelectedService(service);setProblem(job);let q:any={p_service:service,p_radius_km:25};if(coords){q.p_lat=coords.latitude;q.p_lon=coords.longitude}const {data,error}=await supabase.rpc('marketplace_search',q);if(error)Alert.alert('Marketplace',error.message);else{setPros(data||[]);setTab('Pros')}}
 async function saveAddress(){const {error}=await supabase.from('customer_locations').upsert({user_id:session.user.id,address,latitude:coords?.latitude||null,longitude:coords?.longitude||null,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)Alert.alert('Address',error.message);else setEditAddress(false)}
 async function createBooking(pro:any){if(sendingNow)return;sendingNow=true;setSending(true);try{const {count}=await supabase.from('bookings').select('id',{count:'exact',head:true}).eq('customer_id',session.user.id).eq('professional_id',pro.id).eq('service_type',selectedService).in('status',['requested','matched']);if(count){setSelectedPro(null);setTab('Bookings');Alert.alert('Already sent','You already sent this request.')}else await placeBooking(pro)}catch{Alert.alert('Booking','Could not send. Check your internet and try again.')}finally{sendingNow=false;setSending(false)}}
 async function placeBooking(pro:any){if(!problem.trim())return Alert.alert('Describe the problem','Tell the professional what needs fixing.');if(!address.trim())return Alert.alert('Address needed','Enter your service address.');await saveAddress();const {error}=await supabase.from('bookings').insert({customer_id:session.user.id,service_type:selectedService,problem:offer?`${problem} (Offer: ${offer.title})`:problem,professional_id:pro.id,status:'requested',estimated_price:pro.hourly_rate||null,address,latitude:coords?.latitude||null,longitude:coords?.longitude||null});if(error)Alert.alert('Booking',error.message);else{setSelectedPro(null);setProblem('');setOffer(null);Alert.alert('Request sent','Your request was sent to the professional.');setTab('Bookings')}}
 const query=search.trim().toLowerCase()
 const shown=query?services.filter(([,n])=>n.toLowerCase().includes(query)):showAll?services:services.slice(0,3)
 const jobs=popular.filter(j=>!query||`${j.name} ${j.service}`.toLowerCase().includes(query))
 const home=tab==='Home'
 return <SafeAreaView edges={['top','left','right']} style={[s.app,home&&{backgroundColor:C.dark}]}><StatusBar style={home?'light':'dark'}/><ScrollView key={tab} style={{backgroundColor:C.bg}} contentContainerStyle={home?{paddingBottom:30}:s.page} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} colors={[C.primary]}/>}>
 {home&&<>
  <View style={s.head}>
   <View style={s.rowBetween}><TouchableOpacity style={s.location} onPress={()=>setEditAddress(!editAddress)}><Icon name="map-marker" size={20} color={C.accent}/><View style={{flex:1}}><Text style={s.headSmall}>Service at</Text><Text style={s.headPlace} numberOfLines={1}>{address||'Add your address'}</Text></View></TouchableOpacity><Text style={s.headBrand}>Next<Text style={{color:C.accent}}>Fix</Text></Text></View>
   <Input icon="magnify" placeholder="What needs fixing?" value={search} onChangeText={setSearch}/>
  </View>
  <View style={s.body}>
   {editAddress&&<><Input placeholder="House, street, landmark, city" value={address} onChangeText={setAddress}/><TouchableOpacity style={s.btn} onPress={saveAddress}><Text style={s.btnText}>Save address</Text></TouchableOpacity></>}
   <View style={s.cats}>{shown.map(([,n])=><TouchableOpacity key={n} style={s.cat} onPress={()=>request(n)}><Tile name={n}/><Text style={s.catText}>{n}</Text></TouchableOpacity>)}{!query&&<TouchableOpacity style={s.cat} onPress={()=>setShowAll(!showAll)}><View style={s.more}><Icon name={showAll?'chevron-up':'dots-horizontal'} size={28} color={C.muted}/></View><Text style={s.catText}>{showAll?'Less':'More'}</Text></TouchableOpacity>}</View>
   {jobs.length>0&&<Text style={s.section}>Popular services</Text>}
   {jobs.map(j=><TouchableOpacity key={j.name} style={s.job} onPress={()=>request(j.service,j.name)}><Tile name={j.service} size={44}/><View style={{flex:1}}><Text style={s.bold}>{j.name}</Text><Text style={s.muted}>Starts at ₹{j.price}</Text></View><View style={s.pill}><Text style={s.btnText}>Book</Text></View></TouchableOpacity>)}
   {shown.length===0&&jobs.length===0&&<Text style={s.muted}>No service matches your search.</Text>}
   <Text style={s.section}>How it works</Text>
   <View style={s.steps}>{[['gesture-tap','Choose a service'],['account-hard-hat','Send request'],['cash','Pay after work']].map(([i,t]:any)=><TouchableOpacity key={t} style={s.step} onPress={()=>{if(i==='gesture-tap')setShowAll(true);else if(i==='account-hard-hat')setTab('Bookings');else Alert.alert('Pay after work','Pay the worker by cash or UPI after the job is done.')}}><Icon name={i} size={26} color={C.primary}/><Text style={s.stepText}>{t}</Text></TouchableOpacity>)}</View>
  </View>
 </>}
 {tab==='Pros'&&<Professionals service={selectedService} pros={pros} choose={setSelectedPro} back={()=>setTab('Home')}/>}
 {tab==='Bookings'&&<Fade key={tick}><Bookings userId={session.user.id}/></Fade>}
 {tab==='Profile'&&<Fade key={tick}><Profile userId={session.user.id} email={session.user.email} onBookings={()=>setTab('Bookings')} onAddressSaved={setAddress}/></Fade>}
 </ScrollView>
 <SafeAreaView edges={['bottom']} style={{backgroundColor:C.card}}><Nav tab={tab} setTab={setTab} items={[['Home','home'],['Bookings','clipboard-text'],['Profile','account']]}/></SafeAreaView>
 {selectedPro&&<KeyboardAvoidingView behavior="padding" style={s.overlay}><View style={s.sheet}><View style={s.rowBetween}><Text style={s.title}>Book service</Text><TouchableOpacity onPress={()=>setSelectedPro(null)}><Icon name="close" size={26} color={C.muted}/></TouchableOpacity></View><View style={s.proCard}><Tile name={selectedService} size={48}/><View style={{flex:1}}><Text style={s.bold}>{selectedPro.business_name||'Professional'}</Text><Text style={s.muted}>★ {selectedPro.rating} • {selectedPro.jobs_completed} jobs</Text></View><Text style={s.price}>₹{selectedPro.hourly_rate||'—'}</Text></View><Input icon="tools" placeholder="What needs fixing?" value={problem} onChangeText={setProblem}/><Input icon="map-marker" placeholder="Service address / landmark" value={address} onChangeText={setAddress}/>{offer&&<Text style={s.offerNote}>First booking offer: {offer.title}</Text>}<Text style={s.muted}>{offer?'Booking charge: free on your first booking':'Booking charge: ₹29, paid with the work amount'}</Text><TouchableOpacity style={s.btn} onPress={()=>createBooking(selectedPro)}><Text style={s.btnText}>{sending?'Sending…':'Request professional'}</Text></TouchableOpacity></View></KeyboardAvoidingView>}
 {home&&offer&&!hideOffer&&<View style={s.popupWrap}><TouchableOpacity style={s.popupClose} onPress={()=>setHideOffer(true)}><Icon name="close" size={22} color={C.text}/></TouchableOpacity><View style={s.popup}><View style={s.popupTop}><Icon name="gift" size={72} color="#FFD166"/><Text style={s.popupKicker}>FIRST BOOKING OFFER</Text><Text style={s.popupTitle}>{offer.title}</Text></View><View style={s.popupBody}><Text style={s.popupMessage}>{offer.message}</Text>{!!offer.terms&&<Text style={s.popupTerms}>{offer.terms}</Text>}<TouchableOpacity style={s.btn} onPress={()=>setHideOffer(true)}><Text style={s.btnText}>Book a service</Text></TouchableOpacity></View></View></View>}
 </SafeAreaView>}

function Professionals({service,pros,choose,back}:any){return <><TouchableOpacity style={s.backRow} onPress={back}><Icon name="arrow-left" size={24} color={C.text}/><Text style={s.title}>{service}</Text></TouchableOpacity>
 {pros.length>0&&<Text style={[s.muted,{marginBottom:10}]}>{pros.length} verified {pros.length===1?'worker':'workers'} available now</Text>}
 {pros.length===0?<View style={s.empty}><Tile name={service} size={72}/><Text style={s.muted}>No verified professionals are available near you yet.</Text></View>:pros.map((p:any)=><View style={s.workCard} key={p.id}>
  <View style={s.userRowTight}><Tile name={service} size={52}/><View style={{flex:1}}><Text style={s.bold}>{p.business_name||'Professional'}</Text><View style={s.verified}><Icon name="check-decagram" size={15} color={C.primary}/><Text style={s.verifiedText}>ID verified</Text></View></View><Text style={s.bigPrice}>₹{p.hourly_rate||'—'}</Text></View>
  <View style={s.facts}><Text style={s.muted}>★ {Number(p.rating)>0?p.rating:'New'}</Text><Text style={s.muted}>{p.years_experience||0} yrs experience</Text><Text style={s.muted}>{p.distance_km==null?'Local':`${Number(p.distance_km).toFixed(1)} km away`}</Text></View>
  <TouchableOpacity style={s.btn} onPress={()=>choose(p)}><Text style={s.btnText}>Book now</Text></TouchableOpacity></View>)}</>}

async function callOther(bookingId:string){const {data,error}=await supabase.rpc('booking_contact',{p_booking:bookingId});const c:any=data?.[0];if(error)Alert.alert('Call',error.message);else if(!c?.phone)Alert.alert('Call','No phone number has been added yet.');else Linking.openURL(`tel:${c.phone}`)}
const CallButton=({id,label}:any)=><TouchableOpacity style={s.call} onPress={()=>callOther(id)}><Icon name="phone" size={18} color="#fff"/><Text style={s.btnText}>{label}</Text></TouchableOpacity>

function arriving(at:string){const m=Math.ceil((new Date(at).getTime()-Date.now())/60000);return m>0?`Arriving in ${m} min`:'Arriving any moment'}

const track=['Requested','Accepted','On the way','Working','Done']
const trackAt:any={requested:0,matched:0,accepted:1,on_the_way:2,in_progress:3,completed:4}

function Progress({status}:any){const at=trackAt[status]??0;return <View style={s.track}>{track.map((label,i)=><View key={label} style={s.trackStep}><View style={s.trackRow}><View style={[s.trackBar,i===0&&{opacity:0},i<=at&&s.trackOn]}/><View style={[s.trackDot,i<=at&&s.trackOn]}>{i<=at&&<Icon name="check" size={12} color="#fff"/>}</View><View style={[s.trackBar,i===track.length-1&&{opacity:0},i<at&&s.trackOn]}/></View><Text style={[s.trackText,i===at&&{color:C.text,fontWeight:'900'}]} numberOfLines={1}>{label}</Text></View>)}</View>}

function Bookings({userId}:any){
 const [rows,setRows]=useState<any[]>([]),[ready,setReady]=useState(false),[view,setView]=useState('Active')
 useEffect(()=>{load();const t=setInterval(load,5000);return()=>clearInterval(t)},[userId])
 async function load(){const get=(cols:string)=>supabase.from('bookings').select(cols).eq('customer_id',userId).order('created_at',{ascending:false});let res:any=await get('*, professional_name');if(res.error)res=await get('*');if(!res.error)setRows(res.data||[]);setReady(true)}
 function cancel(r:any){Alert.alert('Cancel booking','Cancel this request?',[{text:'Keep it'},{text:'Cancel booking',onPress:async()=>{const {data,error}=await supabase.from('bookings').update({status:'cancelled'}).eq('id',r.id).in('status',['requested','matched','accepted']).select('id');if(error)Alert.alert('Booking',error.message);else if(!data?.length)Alert.alert('Booking','Your worker has already started. This booking cannot be cancelled now.');load()}}])}
 const past=(r:any)=>['completed','cancelled'].includes(r.status)
 const list=rows.filter(r=>view==='Past'?past(r):!past(r))
 return <><Text style={s.title}>Your bookings</Text>
  <View style={s.segment}>{['Active','Past'].map(v=><TouchableOpacity key={v} style={[s.segItem,view===v&&s.segOn]} onPress={()=>setView(v)}><Text style={[s.segText,view===v&&{color:'#fff'}]}>{v}</Text></TouchableOpacity>)}</View>
  {!ready?<Spinner/>:list.length===0?<View style={s.empty}><Icon name="clipboard-text-outline" size={64} color={C.muted}/><Text style={s.muted}>No {view.toLowerCase()} bookings.</Text></View>:list.map(r=><View style={s.workCard} key={r.id}>
   <View style={s.userRowTight}><Tile name={r.service_type} size={46}/><View style={{flex:1}}><Text style={s.bold}>{r.service_type}</Text><Text style={s.muted}>{new Date(r.created_at).toLocaleDateString()}</Text></View>{!!(r.final_price??r.estimated_price)&&<Text style={s.bigPrice}>₹{r.final_price??r.estimated_price}</Text>}</View>
   {['accepted','on_the_way'].includes(r.status)&&!!r.eta_at&&<View style={s.eta}><Icon name="moped" size={30} color="#fff"/><View style={{flex:1}}><Text style={s.etaTime}>{arriving(r.eta_at)}</Text><Text style={s.etaSub}>{r.status==='accepted'?'Your worker accepted the job':'Your worker is on the way'}</Text></View></View>}
   {r.status==='cancelled'?<Text style={s.rejectText}>Cancelled</Text>:<Progress status={r.status}/>}
   <Text style={s.jobText}>{r.problem}</Text>
   <Text style={s.muted}>{r.professional_name||'Waiting for professional'}</Text>
   <View style={s.place}><Icon name="map-marker-outline" size={18} color={C.muted}/><Text style={[s.muted,{flex:1}]}>{r.address||'Address not set'}</Text></View>
   {['accepted','on_the_way','in_progress'].includes(r.status)&&<CallButton id={r.id} label="Call worker"/>}
   {r.status==='completed'&&<Text style={s.muted}>Pay the professional ₹{Number(r.final_price||0)+Number(r.booking_fee||0)} by cash or UPI{r.booking_fee>0?` (includes ₹${r.booking_fee} booking charge)`:''}.</Text>}
   {['requested','matched','accepted'].includes(r.status)&&<TouchableOpacity style={s.secondary} onPress={()=>cancel(r)}><Text style={s.rejectText}>Cancel booking</Text></TouchableOpacity>}
  </View>)}</>}

function Row({icon,label,sub,onPress}:any){return <TouchableOpacity style={s.menuRow} onPress={onPress}><Icon name={icon} size={24} color={C.muted}/><View style={{flex:1}}><Text style={s.menuText}>{label}</Text>{!!sub&&<Text style={s.muted}>{sub}</Text>}</View><Icon name="chevron-right" size={24} color={C.text}/></TouchableOpacity>}

function deleteAccount(userId:string){Alert.alert('Delete account','Your account, details and bookings will be removed for good. This cannot be undone.',[{text:'Keep my account'},{text:'Delete',onPress:async()=>{const {error}=await supabase.rpc('delete_my_account');if(error)return Alert.alert('Delete account',error.message)
 // ID photos can only be removed once the worker record is gone.
 const files=await supabase.storage.from('kyc-documents').list(userId);if(files.data?.length)await supabase.storage.from('kyc-documents').remove(files.data.map((f:any)=>`${userId}/${f.name}`))
 await supabase.auth.signOut({scope:'local'});Alert.alert('Account deleted','Your NextFix account has been removed.')}}])}

function Back({title,onPress}:any){return <TouchableOpacity style={s.backRow} onPress={onPress}><Icon name="arrow-left" size={24} color={C.text}/><Text style={s.title}>{title}</Text></TouchableOpacity>}

function PersonalDetails({userId,email,onBack}:any){
 const [p,setP]=useState<any>({}),[ready,setReady]=useState(false),[saving,setSaving]=useState(false)
 useEffect(()=>{load()},[userId])
 async function load(){const {data,error}=await supabase.from('profiles').select('full_name,phone,alt_phone,gender,city,pincode').eq('id',userId).maybeSingle();if(error)return Alert.alert('Profile',error.message);setP(data||{});setReady(true)}
 async function save(){const v=(k:string)=>String(p[k]||'').trim();if(v('full_name').length<2)return Alert.alert('Your name','Enter your full name.');if(!/^[0-9]{10}$/.test(v('phone')))return Alert.alert('Mobile number','Enter a 10 digit mobile number.');if(v('alt_phone')&&!/^[0-9]{10}$/.test(v('alt_phone')))return Alert.alert('Other number','Enter 10 digits or leave it empty.');if(v('pincode')&&!/^[0-9]{6}$/.test(v('pincode')))return Alert.alert('PIN code','Enter a 6 digit PIN code.');setSaving(true);const {error}=await supabase.from('profiles').update({full_name:v('full_name'),phone:v('phone'),alt_phone:v('alt_phone'),gender:p.gender||null,city:v('city'),pincode:v('pincode')}).eq('id',userId).select('id').single();setSaving(false);if(error)Alert.alert('Profile',error.message);else Alert.alert('Saved','Your details are updated.',[{text:'OK',onPress:onBack}])}
 const field=(k:string,label:string,icon:string,extra:any={})=><><Text style={s.label}>{label}</Text><Input icon={icon} placeholder={label} value={p[k]||''} onChangeText={(v:string)=>setP((x:any)=>({...x,[k]:v}))} {...extra}/></>
 const num={keyboardType:'phone-pad',maxLength:10}
 return <><Back title="Personal details" onPress={onBack}/>{!ready?<Spinner/>:<>
  {field('full_name','Full name','account-outline')}
  {field('phone','Mobile number','phone-outline',num)}
  {field('alt_phone','Other number (optional)','phone-plus-outline',num)}
  <Text style={s.label}>Email</Text><Text style={s.readonly}>{email}</Text>
  <Text style={s.label}>Gender (optional)</Text><View style={s.chips}>{['Male','Female','Other'].map(g=><TouchableOpacity key={g} style={[s.chip,p.gender===g&&s.chipOn]} onPress={()=>setP({...p,gender:p.gender===g?null:g})}><Text style={[s.chipText,p.gender===g&&{color:'#fff'}]}>{g}</Text></TouchableOpacity>)}</View>
  {field('city','City','city-variant-outline')}
  {field('pincode','PIN code','mailbox-outline',{keyboardType:'numeric',maxLength:6})}
  <TouchableOpacity style={s.btn} disabled={saving} onPress={save}><Text style={s.btnText}>{saving?'Saving…':'Save details'}</Text></TouchableOpacity></>}</>}

function AddressPage({userId,onBack,onSaved}:any){
 const [address,setAddress]=useState(''),[spot,setSpot]=useState<any>(null),[busy,setBusy]=useState('')
 useEffect(()=>{load()},[userId])
 async function load(){const {data}=await supabase.from('customer_locations').select('*').eq('user_id',userId).maybeSingle();if(data){setAddress(data.address||'');if(data.latitude)setSpot({latitude:data.latitude,longitude:data.longitude})}}
 async function locate(){setBusy('gps');try{const perm=await Location.requestForegroundPermissionsAsync();if(perm.status!=='granted')Alert.alert('Location','Allow location to use this.');else{const {coords}=await Location.getCurrentPositionAsync({});setSpot(coords)}}catch{Alert.alert('Location','Your location could not be read. Try again.')}setBusy('')}
 async function save(){if(!address.trim())return Alert.alert('Address','Enter your house number, street and area.');setBusy('save');const {error}=await supabase.from('customer_locations').upsert({user_id:userId,address:address.trim(),latitude:spot?.latitude||null,longitude:spot?.longitude||null,updated_at:new Date().toISOString()},{onConflict:'user_id'});setBusy('');if(error)Alert.alert('Address',error.message);else{onSaved?.(address.trim());Alert.alert('Saved','Your address is updated.',[{text:'OK',onPress:onBack}])}}
 return <><Back title="Saved address" onPress={onBack}/><Text style={s.label}>House, street, area and landmark</Text><Input icon="map-marker-outline" placeholder="Address" value={address} onChangeText={setAddress}/>
  <TouchableOpacity style={s.secondary} disabled={!!busy} onPress={locate}><Text style={s.secondaryText}>{busy==='gps'?'Finding you…':spot?'✓ Location added. Tap to update':'Use my current location'}</Text></TouchableOpacity>
  <TouchableOpacity style={s.btn} disabled={!!busy} onPress={save}><Text style={s.btnText}>{busy==='save'?'Saving…':'Save address'}</Text></TouchableOpacity></>}

const infoPages:any={payment:['Payment',[['cash','Cash','Pay the worker after the job is done.'],['cellphone','UPI','Pay straight to the worker by any UPI app.'],['information-outline','No money in the app','NextFix does not collect payments.']]],
 safety:['Safety',[['card-account-details-outline','ID checked','Workers are approved by NextFix before they appear.'],['lock-outline','Keep passwords private','NextFix will never ask for your password or OTP.'],['phone-alert-outline','In danger?','Call 112 for emergency help.']]],
 about:['About NextFix',[['home-heart','Your Home. Our Priority.','Home services booked from your phone.']]]}

function InfoPage({id,onBack}:any){const [title,items]=infoPages[id];return <><Back title={title} onPress={onBack}/>{items.map(([icon,head,text]:any)=><View style={s.workCard} key={head}><View style={s.userRowTight}><Icon name={icon} size={28} color={C.primary}/><View style={{flex:1}}><Text style={s.bold}>{head}</Text><Text style={s.muted}>{text}</Text></View></View></View>)}</>}

function Profile({userId,email,onBookings,onAddressSaved}:any){
 const [me,setMe]=useState<any>({}),[page,setPage]=useState('')
 useEffect(()=>{if(!page)load()},[userId,page])
 async function load(){const {data}=await supabase.from('profiles').select('full_name,phone').eq('id',userId).maybeSingle();setMe(data||{})}
 const back=()=>setPage('')
 if(page==='details')return <PersonalDetails userId={userId} email={email} onBack={back}/>
 if(page==='address')return <AddressPage userId={userId} onBack={back} onSaved={onAddressSaved}/>
 if(page)return <InfoPage id={page} onBack={back}/>
 const signOut=()=>Alert.alert('Sign out','Sign out of NextFix?',[{text:'No'},{text:'Sign out',onPress:()=>supabase.auth.signOut()}])
 return <><Text style={s.title}>Profile</Text>
 <View style={s.userCard}><TouchableOpacity style={s.userRow} onPress={()=>setPage('details')}><View style={s.avatar}><Icon name="account" size={30} color={C.primary}/></View><View style={{flex:1}}><Text style={s.userName} numberOfLines={1}>{me.full_name||'Add your name'}</Text><Text style={s.muted} numberOfLines={1}>{me.phone||email}</Text></View><Icon name="chevron-right" size={24} color={C.text}/></TouchableOpacity></View>
 <Row icon="account-edit-outline" label="Personal details" onPress={()=>setPage('details')}/>
 {onBookings&&<Row icon="history" label="My bookings" onPress={onBookings}/>}
 {onBookings&&<Row icon="map-marker-outline" label="Saved address" onPress={()=>setPage('address')}/>}
 {onBookings&&<Row icon="cash-multiple" label="Payment" sub="Cash or UPI after work" onPress={()=>setPage('payment')}/>}
 <Row icon="shield-check-outline" label="Safety" onPress={()=>setPage('safety')}/>
 <Row icon="information-outline" label="About NextFix" onPress={()=>setPage('about')}/>
 {onBookings&&<Policies/>}
 <Row icon="logout" label="Sign out" onPress={signOut}/>
 {onBookings&&<Row icon="delete-outline" label="Delete account" onPress={()=>deleteAccount(userId)}/>}
 {onBookings&&<TouchableOpacity style={s.earn} onPress={()=>Alert.alert('Earn with NextFix','Sign out, tap Create new account, and choose "I want to work". Use a different email.',[{text:'Not now'},{text:'Sign out',onPress:()=>supabase.auth.signOut()}])}><View style={{flex:1}}><Text style={s.bold}>Earn money with NextFix</Text><Text style={s.muted}>Become a professional</Text></View><Icon name="account-hard-hat" size={52} color={C.primary}/></TouchableOpacity>}
 </>}

const badge:any={verified:['check-decagram','Verified','#3DD68C'],pending:['clock-outline','Waiting for approval','#FFD166'],rejected:['alert-circle-outline','Not approved, please update','#FF9B9B']}

const money=(r:any)=>Number(r.final_price??r.estimated_price??0)
const doneOn=(r:any)=>new Date(r.completed_at||r.created_at)
const daysAgo=(n:number)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return d}
const total=(list:any[])=>list.reduce((t,r)=>t+money(r),0)

function Section({title,children}:any){return <><Text style={s.group}>{title}</Text><View style={s.panel}>{children}</View></>}
function Metric({value,label}:any){return <View style={s.metric}><Text style={s.metricNum} numberOfLines={1} adjustsFontSizeToFit>{value}</Text><Text style={s.statLabel}>{label}</Text></View>}

function ProfessionalApp({session,tab,setTab}:any){
 const [personal,setPersonal]=useState(false),[me,setMe]=useState<any>(null),[loaded,setLoaded]=useState(false),[editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[done,setDone]=useState<any[]>([]),[offered,setOffered]=useState<string[]>([])
 const userId=session.user.id
 const {tick,pulling,pull}=usePull()
 useEffect(()=>{if(tick)loadMe()},[tick])
 useEffect(()=>{loadMe();const t=setInterval(loadMe,20000);return()=>clearInterval(t)},[tab,editing])
 async function loadMe(){const {data,error}=await supabase.from('professional_profiles').select('*').eq('id',userId).maybeSingle();if(!error){setMe(data);setLoaded(true)}
  const jobs=await supabase.from('bookings').select('*').eq('professional_id',userId).eq('status','completed').order('created_at',{ascending:false});if(!jobs.error)setDone(jobs.data||[])
  const sv=await supabase.from('professional_services').select('service_name').eq('professional_id',userId);if(!sv.error)setOffered((sv.data||[]).map((x:any)=>x.service_name))}
 async function toggle(){if(!me){setTab('Profile');setEditing(true);return Alert.alert('Complete your profile','Add your details and documents first.')}setBusy(true);const {error}=await supabase.from('professional_profiles').update({available:!me.available}).eq('id',userId).select('id').single();setBusy(false);if(error)Alert.alert('Status',error.message);else loadMe()}
 const status=me?.verification_status
 const [icon,label,color]=badge[status]||['account-alert-outline','Profile not complete','#FFD166']
 const online=!!me?.available,approved=status==='verified'
 const name=me?.business_name||(loaded?'Welcome':'')
 const initials=name.split(' ').filter(Boolean).slice(0,2).map((w:string)=>w[0].toUpperCase()).join('')
 const today=done.filter(r=>doneOn(r)>=daysAgo(0))
 const rating=Number(me?.rating)>0?`★ ${me.rating}`:'New'
 const page=tab==='Earnings'||tab==='Profile'?tab:'Jobs'
 const edit=()=>{setTab('Profile');setEditing(true)}
 const Step=({ok,text,sub}:any)=><View style={s.checkRow}><Icon name={ok?'check-circle':'circle-outline'} size={24} color={ok?C.primary:C.muted}/><View style={{flex:1}}><Text style={s.bold}>{text}</Text><Text style={s.muted}>{sub}</Text></View></View>
 return <SafeAreaView edges={['top','left','right']} style={[s.app,{backgroundColor:C.dark}]}><StatusBar style="light"/><ScrollView key={page+editing+personal} style={{backgroundColor:C.bg}} contentContainerStyle={{paddingBottom:30}} keyboardShouldPersistTaps="handled" refreshControl={editing?undefined:<RefreshControl refreshing={pulling} onRefresh={pull} colors={[C.primary]}/>}>
  <View style={s.partnerHead}>
   <View style={s.userRowTight}><View style={s.initials}><Text style={s.initialsText}>{initials}</Text></View><View style={{flex:1}}><Text style={s.proName} numberOfLines={1}>{name}</Text><Text style={s.headSmall} numberOfLines={1}>{offered.length?offered.join(' • '):'NextFix Partner'}</Text><View style={s.badge}><Icon name={icon} size={14} color={color}/><Text style={[s.badgeText,{color}]}>{label}</Text></View></View></View>
   {page==='Jobs'&&<TouchableOpacity style={s.duty} disabled={busy||!loaded} onPress={toggle}><View style={[s.dot,{backgroundColor:online?C.primary:'#B7C2BD'}]}/><View style={{flex:1}}><Text style={s.bold}>{online?'You are online':'You are offline'}</Text><Text style={s.muted}>{online?'Customers can book you':'Turn on to receive jobs'}</Text></View><Icon name={online?'toggle-switch':'toggle-switch-off-outline'} size={46} color={online?C.primary:C.muted}/></TouchableOpacity>}
  </View>
  <View style={s.body}>{!loaded?<Spinner/>:<Fade key={tick}>
   {page==='Jobs'&&<>
    <View style={s.metrics}><Metric value={`₹${total(today)}`} label="Today's earnings"/><Metric value={today.length} label="Jobs today"/><Metric value={rating} label="Rating"/></View>
    {loaded&&!approved&&<Section title="GET STARTED"><Step ok={!!me} text="Add your details and ID" sub={me?'Submitted':'Takes a few minutes'}/><Step ok={false} text="Admin approval" sub={status==='rejected'?me.verification_note:me?'We are checking your documents':'After you submit'}/><Step ok={false} text="Go online" sub="Start receiving jobs"/>{(!me||status==='rejected')&&<TouchableOpacity style={s.btn} onPress={edit}><Text style={s.btnText}>{me?'Fix my documents':'Complete profile'}</Text></TouchableOpacity>}</Section>}
    <ProfessionalJobs userId={userId} onChange={loadMe}/>
   </>}
   {page==='Earnings'&&<Earnings done={done}/>}
   {page==='Profile'&&personal&&<PersonalDetails userId={userId} email={session.user.email} onBack={()=>setPersonal(false)}/>}
   {page==='Profile'&&!editing&&!personal&&<>
    <View style={s.metrics}><Metric value={rating} label="Rating"/><Metric value={done.length} label="Jobs done"/><Metric value={me?.years_experience||0} label="Years"/></View>
    {me?.pending_rate!=null&&<Text style={s.offerNote}>New rate ₹{me.pending_rate} is waiting for admin approval.</Text>}
    <Wallet done={done}/><Section title="MY ACCOUNT">
     <Row icon="account-outline" label="Personal details" sub="Name, phone and city" onPress={()=>setPersonal(true)}/>
    </Section>
    <Section title="MY WORK">
     <Row icon="account-edit-outline" label="Work details" sub={me?.service_area||'Business name, area and experience'} onPress={edit}/>
     <Row icon="tools" label="Services and rate" sub={`${offered.length} services • ₹${me?.hourly_rate||0}`} onPress={edit}/>
     <Row icon="card-account-details-outline" label="ID documents" sub={label} onPress={edit}/>
     <Row icon="wallet-outline" label="Earnings" sub={`₹${total(done)} earned`} onPress={()=>setTab('Earnings')}/>
    </Section>
    <Section title="HELP AND SAFETY">
     <Row icon="cash-multiple" label="How you get paid" sub="Cash or UPI from the customer" onPress={()=>Alert.alert('Payments','Collect payment from the customer by cash or UPI after the work is done.')}/>
     <Row icon="shield-check-outline" label="Safety" sub="Stay safe on the job" onPress={()=>Alert.alert('Safety','Never share your password. Do not enter a home if you feel unsafe.')}/>
     <Policies worker/><Row icon="delete-outline" label="Delete account" onPress={()=>deleteAccount(userId)}/>
    </Section>
    <TouchableOpacity style={s.signOut} onPress={()=>supabase.auth.signOut()}><Icon name="logout" size={20} color="#B42318"/><Text style={s.rejectText}>Sign out</Text></TouchableOpacity>
    <TouchableOpacity style={s.secondary} onPress={()=>deleteAccount(userId)}><Text style={s.rejectText}>Delete account</Text></TouchableOpacity>
   </>}
   {page==='Profile'&&editing&&<><TouchableOpacity style={s.backRow} onPress={()=>setEditing(false)}><Icon name="arrow-left" size={24} color={C.text}/><Text style={s.bold}>Back</Text></TouchableOpacity><ProfessionalProfile userId={userId}/></>}
  </Fade>}</View>
 </ScrollView><SafeAreaView edges={['bottom']} style={{backgroundColor:C.card}}><Nav tab={page} setTab={(t:string)=>{setEditing(false);setPersonal(false);setTab(t)}} items={[['Jobs','clipboard-text'],['Earnings','wallet'],['Profile','account']]}/></SafeAreaView></SafeAreaView>}

function Earnings({done}:any){
 const days=[6,5,4,3,2,1,0].map(n=>{const from=daysAgo(n),to=daysAgo(n-1);return {label:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][from.getDay()],sum:total(done.filter((r:any)=>doneOn(r)>=from&&doneOn(r)<to))}})
 const week=days.reduce((t,d)=>t+d.sum,0),top=Math.max(1,...days.map(d=>d.sum))
 return <><Wallet done={done}/><View style={s.earnCard}><Text style={s.earnSub}>Last 7 days</Text><Text style={s.earnBig}>₹{week}</Text><Text style={s.earnSub}>All time ₹{total(done)}</Text></View>
  <View style={s.chart}>{days.map((d,i)=><View key={i} style={s.barCol}><Text style={s.barNum} numberOfLines={1}>{d.sum?`₹${d.sum}`:''}</Text><View style={[s.bar,{height:6+Math.round(d.sum/top*90)},!d.sum&&{backgroundColor:C.line}]}/><Text style={s.statLabel}>{d.label}</Text></View>)}</View>
  <Text style={s.group}>COMPLETED JOBS</Text>{done.length===0?<Text style={s.muted}>Your completed jobs will show here.</Text>:done.map((r:any)=><View style={s.line} key={r.id}><Tile name={r.service_type} size={42}/><View style={{flex:1}}><Text style={s.bold}>{r.service_type}</Text><Text style={s.muted}>{doneOn(r).toLocaleDateString()}</Text></View><Text style={s.price}>₹{money(r)}</Text></View>)}</>}

const steps:any={requested:['New request','accepted','Accept job'],accepted:['Accepted','on_the_way','I am on the way'],on_the_way:['On the way','in_progress','Start job'],in_progress:['Working','completed','Complete job'],completed:['Completed'],cancelled:['Cancelled']}

// Straight-line distance, stretched for real roads, at about 20 km/h in town.
function travelMinutes(a:number,b:number,c:number,d:number){const r=(x:number)=>x*Math.PI/180;const h=Math.sin(r(c-a)/2)**2+Math.cos(r(a))*Math.cos(r(c))*Math.sin(r(d-b)/2)**2;const km=12742*Math.asin(Math.sqrt(h));return Math.max(5,Math.ceil(km*1.4*3+3))}

function ProfessionalJobs({userId,onChange}:any){
 const [rows,setRows]=useState<any[]>([]),[view,setView]=useState('New'),[asking,setAsking]=useState(''),[suggest,setSuggest]=useState(0),[closing,setClosing]=useState(''),[amount,setAmount]=useState(''),[ready,setReady]=useState(false)
 useEffect(()=>{load();const t=setInterval(load,5000);return()=>clearInterval(t)},[userId])
 async function load(){const {data,error}=await supabase.from('bookings').select('*').eq('professional_id',userId).order('created_at',{ascending:false});if(!error)setRows(data||[]);setReady(true)}
 async function askTime(r:any){setAsking(r.id);setSuggest(0);if(!r.latitude||!r.longitude)return;try{const perm=await Location.requestForegroundPermissionsAsync();if(perm.status!=='granted')return;const {coords}=await Location.getCurrentPositionAsync({});setSuggest(travelMinutes(coords.latitude,coords.longitude,r.latitude,r.longitude))}catch{}}
 async function setStatus(id:string,status:string,minutes?:number,paid?:number){const changes:any={status};if(paid!==undefined){changes.final_price=paid}if(minutes)changes.eta_at=new Date(Date.now()+minutes*60000).toISOString();const {error}=await supabase.from('bookings').update(changes).eq('id',id);if(!error){setAsking('');setClosing('')}if(error)Alert.alert('Job',error.message);else{if(status==='accepted')setView('Active');load();onChange()}}
 function complete(r:any){if(!/^[0-9]+$/.test(amount.trim()))return Alert.alert('Amount','Enter the amount the customer paid, in rupees.');setStatus(r.id,'completed',undefined,Number(amount))}
 function directions(r:any){const q=r.latitude&&r.longitude?`${r.latitude},${r.longitude}`:r.address;if(!q)return Alert.alert('Directions','No location for this job.');Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`)}
 const groups:any={New:['requested','matched'],Active:['accepted','on_the_way','in_progress'],Done:['completed','cancelled']}
 const list=rows.filter(r=>groups[view].includes(r.status))
 return <><View style={s.segment}>{Object.keys(groups).map(g=><TouchableOpacity key={g} style={[s.segItem,view===g&&s.segOn]} onPress={()=>setView(g)}><Text style={[s.segText,view===g&&{color:'#fff'}]}>{g} ({rows.filter(r=>groups[g].includes(r.status)).length})</Text></TouchableOpacity>)}</View>
 {!ready?<Spinner/>:list.length===0?<View style={s.empty}><Icon name="clipboard-clock-outline" size={64} color={C.muted}/><Text style={s.muted}>No {view.toLowerCase()} jobs right now.</Text></View>:list.map(r=>{const [label,next,action]=steps[r.status]||[r.status];return <View style={s.jobCard} key={r.id}>
  <View style={s.userRowTight}><Tile name={r.service_type} size={46}/><View style={{flex:1}}><Text style={s.bold}>{r.service_type}</Text><Text style={s.status2}>{label}</Text></View>{!!r.estimated_price&&<Text style={s.price}>₹{r.estimated_price}</Text>}</View>
  <Text style={s.jobText}>{r.problem}</Text>
  <View style={s.place}><Icon name="map-marker-outline" size={18} color={C.muted}/><Text style={[s.muted,{flex:1}]}>{r.address||'Customer location saved'}</Text></View>
  {['accepted','on_the_way','in_progress'].includes(r.status)&&<CallButton id={r.id} label="Call customer"/>}
  {view!=='Done'&&<View style={s.actions}><TouchableOpacity style={s.lineBtn} onPress={()=>directions(r)}><Text style={s.secondaryText}>Directions</Text></TouchableOpacity>{next&&<TouchableOpacity style={s.smallBtn} onPress={()=>['accepted','on_the_way'].includes(next)?askTime(r):next==='completed'?(setClosing(r.id),setAmount(String(r.estimated_price||''))):setStatus(r.id,next)}><Text style={s.btnText}>{action}</Text></TouchableOpacity>}</View>}
  {closing===r.id&&next==='completed'&&<><Text style={s.label}>Work amount{r.booking_fee>0?` (also collect ₹${r.booking_fee} booking charge)`:''}</Text><Input icon="currency-inr" keyboardType="numeric" placeholder="Amount" value={amount} onChangeText={setAmount}/><TouchableOpacity style={s.btn} onPress={()=>complete(r)}><Text style={s.btnText}>Mark completed</Text></TouchableOpacity></>}
  {asking===r.id&&['accepted','on_the_way'].includes(next)&&<><Text style={s.label}>When will you reach the customer?</Text>{suggest>0&&<Text style={s.muted}>About {suggest} min from where you are now.</Text>}<View style={s.chips}>{Array.from(new Set([suggest,10,15,30,45,60].filter(m=>m>0))).map(m=><TouchableOpacity key={m} style={[s.chip,m===suggest&&s.chipOn]} onPress={()=>setStatus(r.id,next,m)}><Text style={[s.chipText,m===suggest&&{color:'#fff'}]}>{m} min</Text></TouchableOpacity>)}</View></>}
  {['requested','accepted','on_the_way'].includes(r.status)&&<TouchableOpacity style={s.secondary} onPress={()=>Alert.alert('Decline job','Are you sure?',[{text:'No'},{text:'Yes, decline',onPress:()=>setStatus(r.id,'cancelled')}])}><Text style={s.rejectText}>Decline</Text></TouchableOpacity>}
 </View>})}</>}

function ProfessionalProfile({userId}:any){const [p,setP]=useState<any>({}),[selected,setSelected]=useState<string[]>([]),[saving,setSaving]=useState(false),[docs,setDocs]=useState<any>({}),[previews,setPreviews]=useState<any>({}),[busyDoc,setBusyDoc]=useState(''),[masked,setMasked]=useState(false);useEffect(()=>{load()},[userId]);async function load(){const {data}=await supabase.from('professional_profiles').select('*').eq('id',userId).maybeSingle();if(data){setP(data);setDocs({front:data.kyc_document_path,back:data.kyc_back_path,selfie:data.kyc_selfie_path});const {data:sv}=await supabase.from('professional_services').select('service_name').eq('professional_id',userId);setSelected((sv||[]).map(x=>x.service_name))}}
 const locked=p.verification_status==='verified'
 const idType=idTypes.some(([k])=>k===p.kyc_id_type)?p.kyc_id_type:'voter_id'
 async function pickDoc(slot:string){const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,type:'image/*'});if(result.canceled)return;const file=result.assets[0];setBusyDoc(slot);try{const ext=(file.name.split('.').pop()||'jpg').toLowerCase();const path=`${userId}/${slot}-${Date.now()}.${ext}`;const body=await (await fetch(file.uri)).arrayBuffer();if(!body.byteLength)throw new Error('The photo could not be read. Choose it again.');const {error}=await supabase.storage.from('kyc-documents').upload(path,body,{contentType:file.mimeType||'image/jpeg'});if(error)throw error;setDocs((d:any)=>({...d,[slot]:path}));setPreviews((v:any)=>({...v,[slot]:file.uri}))}catch(e:any){Alert.alert('Upload',e.message)}setBusyDoc('')}
 async function save(){if(!locked){if(!docs.front||!docs.selfie||(idType!=='pan'&&!docs.back))return Alert.alert('Documents needed',idType==='pan'?'Add the front of your PAN card and a selfie.':'Add the front and back of your ID and a selfie.');if(idType==='masked_aadhaar'&&!masked&&p.kyc_id_type!=='masked_aadhaar')return Alert.alert('Masked Aadhaar','Confirm that the first 8 digits are hidden.')}setSaving(true);let loc:any=null;const perm=await Location.requestForegroundPermissionsAsync();if(perm.status==='granted'){const l=await Location.getCurrentPositionAsync({});loc=l.coords}const payload={id:userId,business_name:p.business_name||'',bio:p.bio||'',years_experience:Number(p.years_experience)||0,service_area:p.service_area||'',hourly_rate:Number(p.hourly_rate)||0,latitude:loc?.latitude||p.latitude||null,longitude:loc?.longitude||p.longitude||null,verification_status:p.verification_status==='verified'?'verified':'pending',kyc_id_type:locked?p.kyc_id_type:idType,kyc_id_last4:p.kyc_id_last4||'',kyc_document_path:docs.front||null,kyc_back_path:docs.back||null,kyc_selfie_path:docs.selfie||null,submitted_at:new Date().toISOString()};const {error}=await supabase.from('professional_profiles').upsert(payload);if(error)Alert.alert('Profile',error.message);else{await supabase.from('professional_services').delete().eq('professional_id',userId);if(selected.length)await supabase.from('professional_services').insert(selected.map(service_name=>({professional_id:userId,service_name})));Alert.alert('Submitted',p.verification_status==='verified'?'Profile saved. A new price only shows after an admin approves it.':'Profile and verification details are saved for admin review.');await load()}setSaving(false)}
 return <><Text style={s.title}>Professional profile</Text><Text style={s.label}>Business name</Text><TextInput placeholderTextColor={C.muted} style={s.input} placeholder="Business name" value={p.business_name||''} onChangeText={v=>setP({...p,business_name:v})}/><Text style={s.label}>Years of experience</Text><TextInput placeholderTextColor={C.muted} style={s.input} placeholder="Years of experience" keyboardType="numeric" value={String(p.years_experience||'')} onChangeText={v=>setP({...p,years_experience:v})}/><Text style={s.label}>Service area</Text><TextInput placeholderTextColor={C.muted} style={s.input} placeholder="Service area" value={p.service_area||''} onChangeText={v=>setP({...p,service_area:v})}/><Text style={s.label}>Starting/visit price</Text><TextInput placeholderTextColor={C.muted} style={s.input} placeholder="Starting/visit price" keyboardType="numeric" value={String(p.hourly_rate||'')} onChangeText={v=>setP({...p,hourly_rate:v})}/>{p.pending_rate!=null&&<Text style={s.offerNote}>New price ₹{p.pending_rate} is waiting for admin approval.</Text>}<Text style={s.label}>Bio</Text><TextInput placeholderTextColor={C.muted} style={s.input} placeholder="Bio" value={p.bio||''} onChangeText={v=>setP({...p,bio:v})}/><Text style={s.section}>Identity check</Text>
 {!!p.verification_status&&<View style={[s.note,p.verification_status==='rejected'&&s.noteBad]}><Text style={s.bold}>{p.verification_status==='verified'?'Approved':p.verification_status==='rejected'?'Rejected':'Waiting for approval'}</Text>{p.verification_status==='rejected'&&<Text style={s.muted}>{p.verification_note||'Upload clearer photos and submit again.'}</Text>}{locked&&<Text style={s.muted}>Your documents are locked after approval.</Text>}</View>}
 {!locked&&<><Text style={s.label}>ID type</Text><View style={s.chips}>{idTypes.map(([k,t])=><TouchableOpacity key={k} style={[s.chip,idType===k&&s.chipOn]} onPress={()=>setP({...p,kyc_id_type:k})}><Text style={[s.chipText,idType===k&&{color:'#fff'}]}>{t}</Text></TouchableOpacity>)}</View>
 {idType==='masked_aadhaar'&&<TouchableOpacity style={s.check} onPress={()=>setMasked(!masked)}><Icon name={masked?'checkbox-marked':'checkbox-blank-outline'} size={24} color={C.primary}/><Text style={[s.muted,{flex:1}]}>The first 8 digits are hidden. Full Aadhaar numbers are rejected.</Text></TouchableOpacity>}
 <Text style={s.label}>Last 4 characters of ID number</Text><TextInput placeholderTextColor={C.muted} style={s.input} placeholder="Last 4 characters" autoCapitalize="characters" maxLength={4} value={p.kyc_id_last4||''} onChangeText={v=>setP({...p,kyc_id_last4:v})}/>
 {[['front','Front of ID','card-account-details-outline'],['back',idType==='pan'?'Back of ID (not needed for PAN)':'Back of ID','card-outline'],['selfie','Your selfie','account-box-outline']].map(([slot,label,icon])=><TouchableOpacity key={slot} style={s.upload} disabled={!!busyDoc} onPress={()=>pickDoc(slot)}>{previews[slot]?<Image source={{uri:previews[slot]}} style={s.thumb}/>:<View style={s.thumb}><Icon name={icon as any} size={28} color={C.primary}/></View>}<View style={{flex:1}}><Text style={s.bold}>{label}</Text><Text style={s.muted}>{busyDoc===slot?'Uploading…':docs[slot]?'Added. Tap to change':'Tap to choose a photo'}</Text></View>{!!docs[slot]&&<Icon name="check-circle" size={22} color={C.primary}/>}</TouchableOpacity>)}
 <Text style={[s.muted,{marginTop:8}]}>Take your selfie with the camera first, then choose it here. Only NextFix admins and you can open these photos.</Text></>}
 <Text style={s.section}>Services offered</Text><View style={s.cats}>{services.map(([,name])=><TouchableOpacity key={name} style={s.cat} onPress={()=>setSelected(v=>v.includes(name)?v.filter(x=>x!==name):[...v,name])}><View style={[s.pick,selected.includes(name)&&s.pickOn]}><Tile name={name}/></View><Text style={s.catText} numberOfLines={1} adjustsFontSizeToFit>{name}</Text></TouchableOpacity>)}</View><TouchableOpacity style={s.btn} onPress={save}><Text style={s.btnText}>{saving?'Saving…':'Save & submit for verification'}</Text></TouchableOpacity></>}

function AdminApp({session,tab,setTab}:any){return <SafeAreaView style={s.app}><StatusBar style="dark"/><ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"><Text style={s.brand}>Next<Text style={{color:C.primary}}>Fix</Text> Admin</Text>{tab==='Admin'&&<><AdminHome/><AdminVerification/></>}{tab==='Prices'&&<AdminPrices/>}{tab==='Profile'&&<Profile userId={session.user.id} email={session.user.email}/>}</ScrollView><Nav tab={tab} setTab={setTab} items={[['Admin','shield-check'],['Prices','tag'],['Profile','account']]}/></SafeAreaView>}

function AdminPrices(){
 const [rows,setRows]=useState<any[]>([]),[name,setName]=useState(''),[service,setService]=useState('Plumbing'),[price,setPrice]=useState('')
 useEffect(()=>{load()},[])
 async function load(){const {data,error}=await supabase.from('service_prices').select('*').order('id');if(error)Alert.alert('Prices',error.message);else setRows(data||[])}
 const edit=(id:number,v:string)=>setRows(r=>r.map(x=>x.id===id?{...x,price:v}:x))
 async function update(id:number,changes:any){const {error}=await supabase.from('service_prices').update(changes).eq('id',id).select('id').single();if(error)Alert.alert('Prices',error.message);else{Alert.alert('Saved','Customers will see this the next time they open Home.');load()}}
 const valid=(v:any)=>/^[1-9][0-9]*$/.test(String(v).trim())
 function savePrice(r:any){if(!valid(r.price))return Alert.alert('Price','Enter a whole number above 0.');update(r.id,{price:Number(r.price)})}
 async function add(){if(!name.trim()||!valid(price))return Alert.alert('New service','Enter a name and a price.');const {error}=await supabase.from('service_prices').insert({name:name.trim(),service,price:Number(price)}).select('id').single();if(error)Alert.alert('New service',error.message);else{setName('');setPrice('');load()}}
 return <><Text style={s.title}>Service prices</Text><Text style={s.muted}>Starting prices shown to customers on Home.</Text>
 {rows.map(r=><View style={s.booking} key={r.id}><Text style={s.bold}>{r.name}</Text><Text style={s.muted}>{r.service}{r.active?'':' • Hidden'}</Text><Input icon="currency-inr" keyboardType="numeric" value={String(r.price)} onChangeText={(v:string)=>edit(r.id,v)}/><View style={s.actions}><TouchableOpacity style={s.smallBtn} onPress={()=>savePrice(r)}><Text style={s.btnText}>Save price</Text></TouchableOpacity><TouchableOpacity style={s.rejectBtn} onPress={()=>update(r.id,{active:!r.active})}><Text style={r.active?s.rejectText:s.secondaryText}>{r.active?'Hide':'Show'}</Text></TouchableOpacity></View></View>)}
 <Text style={s.section}>Add a service</Text><Input icon="tools" placeholder="Name, for example Switch repair" value={name} onChangeText={setName}/><View style={s.chips}>{services.map(([,n])=><TouchableOpacity key={n} style={[s.chip,service===n&&s.chipOn]} onPress={()=>setService(n)}><Text style={[s.chipText,service===n&&{color:'#fff'}]}>{n}</Text></TouchableOpacity>)}</View><Input icon="currency-inr" placeholder="Price" keyboardType="numeric" value={price} onChangeText={setPrice}/><TouchableOpacity style={s.btn} onPress={add}><Text style={s.btnText}>Add service</Text></TouchableOpacity></>}

function AdminVerification(){
 const [rows,setRows]=useState<any[]>([]),[photos,setPhotos]=useState<any>({}),[rejecting,setRejecting]=useState(''),[reason,setReason]=useState('')
 useEffect(()=>{load()},[])
 async function load(){const {data,error}=await supabase.from('professional_profiles').select('*, profiles(full_name,phone)').order('submitted_at',{ascending:false});if(error)Alert.alert('Admin',error.message);else setRows(data||[])}
 async function change(id:string,changes:any,done:string){const {error}=await supabase.from('professional_profiles').update(changes).eq('id',id).select('id').single();if(error)return Alert.alert('Admin',error.message);setRejecting('');setReason('');await load();Alert.alert('Done',done)}
 async function showPhotos(p:any){const out:any[]=[];for(const [label,path] of [['Front',p.kyc_document_path],['Back',p.kyc_back_path],['Selfie',p.kyc_selfie_path]]){if(!path)continue;const {data,error}=await supabase.storage.from('kyc-documents').createSignedUrl(path,300);if(error)return Alert.alert('Document',error.message);out.push({label,url:data.signedUrl})}setPhotos((v:any)=>({...v,[p.id]:out}))}
 function approve(p:any){const go=()=>change(p.id,{verification_status:'verified',verification_note:'Approved by NextFix admin'},'Approved.');if(p.kyc_document_path&&p.kyc_selfie_path)go();else Alert.alert('Documents missing','Approve without all documents?',[{text:'No'},{text:'Approve',onPress:go}])}
 function reject(p:any){if(!reason.trim())return Alert.alert('Reason needed','Tell the professional what to fix.');change(p.id,{verification_status:'rejected',verification_note:reason.trim()},'Rejected. The professional can see your reason.')}
 return <><Text style={s.title}>Professional verification</Text><Text style={s.muted}>Check the ID and selfie before you approve.</Text>{rows.length===0?<Text style={s.muted}>No professional applications yet.</Text>:rows.map(p=><View style={s.booking} key={p.id}>
  <Text style={s.cardText}>{p.business_name||'Unnamed business'}</Text><Text style={s.muted}>{p.profiles?.full_name||'No name'} {p.profiles?.phone?`• ${p.profiles.phone}`:''}</Text><Text style={s.muted}>{p.years_experience||0} years • {p.service_area||'No area'} • ₹{p.hourly_rate||0}</Text><Text style={s.muted}>{(idTypes.find(([k])=>k===p.kyc_id_type)||['','ID'])[1]}{p.kyc_id_last4?` ending ${p.kyc_id_last4}`:''}</Text><Text style={s.muted}>{p.bio||''}</Text>
  <Text style={s.status}>{p.verification_status==='verified'?'✓ Approved':p.verification_status==='rejected'?'Rejected':'Waiting for approval'}</Text>
  {p.verification_status==='rejected'&&<Text style={s.muted}>Reason: {p.verification_note}</Text>}
  <TouchableOpacity onPress={()=>showPhotos(p)}><Text style={[s.secondaryText,{paddingVertical:10}]}>{p.kyc_document_path?'View ID photos':'No documents uploaded'}</Text></TouchableOpacity>
  {(photos[p.id]||[]).map((f:any)=><View key={f.label}><Text style={s.label}>{f.label}</Text><TouchableOpacity onPress={()=>Linking.openURL(f.url)}><Image source={{uri:f.url}} style={s.photo} resizeMode="contain"/></TouchableOpacity></View>)}
  {p.pending_rate!=null&&<><Text style={s.offerNote}>Price change asked: ₹{p.hourly_rate||0} → ₹{p.pending_rate}</Text><View style={s.actions}><TouchableOpacity style={s.smallBtn} onPress={()=>change(p.id,{hourly_rate:p.pending_rate,pending_rate:null},'New price approved.')}><Text style={s.btnText}>Approve price</Text></TouchableOpacity><TouchableOpacity style={s.rejectBtn} onPress={()=>change(p.id,{pending_rate:null},'Old price kept.')}><Text style={s.rejectText}>Keep old price</Text></TouchableOpacity></View></>}
  {rejecting===p.id?<><Input icon="message-alert-outline" placeholder="Reason, for example photo is blurred" value={reason} onChangeText={setReason}/><View style={s.actions}><TouchableOpacity style={s.rejectBtn} onPress={()=>reject(p)}><Text style={s.rejectText}>Send rejection</Text></TouchableOpacity><TouchableOpacity style={s.lineBtn} onPress={()=>setRejecting('')}><Text style={s.secondaryText}>Cancel</Text></TouchableOpacity></View></>:<View style={s.actions}>{p.verification_status!=='verified'&&<TouchableOpacity style={s.smallBtn} onPress={()=>approve(p)}><Text style={s.btnText}>Approve</Text></TouchableOpacity>}<TouchableOpacity style={s.rejectBtn} onPress={()=>{setRejecting(p.id);setReason('')}}><Text style={s.rejectText}>{p.verification_status==='verified'?'Remove approval':'Reject'}</Text></TouchableOpacity></View>}
 </View>)}</>}


const s=StyleSheet.create({app:{flex:1,backgroundColor:C.bg},page:{padding:20,paddingBottom:30},
authScreen:{flex:1,backgroundColor:C.dark},authTop:{alignItems:'center',paddingVertical:36},wordmark:{fontSize:40,fontWeight:'900',color:'#fff'},tagline:{color:'#CFE6DD',marginTop:4},authCard:{flexGrow:1,backgroundColor:C.bg,borderTopLeftRadius:28,borderTopRightRadius:28,padding:24},
switch:{flexDirection:'row',backgroundColor:C.line,borderRadius:14,padding:4,marginBottom:6},switchBtn:{flex:1,paddingVertical:11,borderRadius:11,alignItems:'center'},switchOn:{backgroundColor:C.primary},switchText:{fontWeight:'800',color:C.muted},
field:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:14,paddingHorizontal:14,marginTop:12},fieldText:{flex:1,color:C.text,paddingVertical:14,fontSize:15},
input:{backgroundColor:C.card,color:C.text,borderWidth:1,borderColor:C.line,borderRadius:14,padding:15,marginTop:12},
head:{backgroundColor:C.dark,paddingHorizontal:20,paddingTop:12,paddingBottom:22,borderBottomLeftRadius:24,borderBottomRightRadius:24},headSmall:{fontSize:12,color:'#BFE9D5'},headPlace:{fontSize:15,fontWeight:'800',color:'#fff'},headBrand:{fontSize:20,fontWeight:'900',color:'#fff',marginLeft:12},body:{paddingHorizontal:20,paddingTop:18},
more:{width:56,height:56,borderRadius:16,backgroundColor:'#E9EEEC',alignItems:'center',justifyContent:'center'},job:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:16,padding:12,marginBottom:10},steps:{flexDirection:'row',gap:10},step:{flex:1,alignItems:'center',gap:6,backgroundColor:'#E1F5EA',borderRadius:14,paddingVertical:14,paddingHorizontal:6},stepText:{fontSize:11,fontWeight:'700',color:C.text,textAlign:'center'},
userCard:{backgroundColor:C.card,borderRadius:18,paddingHorizontal:16,marginTop:8,marginBottom:8,elevation:4,shadowColor:'#000',shadowOpacity:0.08,shadowRadius:8},userRow:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:18},avatar:{width:52,height:52,borderRadius:26,backgroundColor:'#E1F5EA',alignItems:'center',justifyContent:'center'},userName:{fontSize:17,fontWeight:'800',color:C.text},menuRow:{flexDirection:'row',alignItems:'center',gap:18,paddingVertical:18,paddingHorizontal:6,borderBottomWidth:1,borderColor:C.line},menuText:{fontSize:16,fontWeight:'700',color:C.text},earn:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'#E1F5EA',borderRadius:16,padding:18,marginTop:24},
popupWrap:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#06221BB3',justifyContent:'center',padding:30},popupClose:{alignSelf:'flex-end',width:36,height:36,borderRadius:18,backgroundColor:'#fff',alignItems:'center',justifyContent:'center',marginBottom:10},popup:{borderRadius:24,overflow:'hidden',backgroundColor:C.card},popupTop:{backgroundColor:C.primary,alignItems:'center',padding:24},popupKicker:{color:'#E1F5EA',fontWeight:'800',fontSize:12,marginTop:8},popupTitle:{color:'#fff',fontWeight:'900',fontSize:30,textAlign:'center',marginTop:6},popupBody:{padding:22},popupMessage:{fontSize:18,fontWeight:'800',color:C.text,textAlign:'center'},popupTerms:{fontSize:12,color:C.muted,textAlign:'center',marginTop:8},offerNote:{color:C.primary,fontWeight:'800',marginTop:12},
loading:{flex:1,backgroundColor:C.dark,alignItems:'center',justifyContent:'center'},
pick:{borderWidth:2,borderColor:'transparent',borderRadius:19,padding:2},pickOn:{borderColor:C.primary},chips:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:12},chip:{borderWidth:1,borderColor:C.line,backgroundColor:C.card,borderRadius:20,paddingHorizontal:12,paddingVertical:8},chipOn:{backgroundColor:C.primary,borderColor:C.primary},chipText:{fontSize:13,fontWeight:'700',color:C.text},
proName:{fontSize:22,fontWeight:'900',color:'#fff'},badge:{flexDirection:'row',alignItems:'center',gap:6,marginTop:8},badgeText:{fontSize:13,fontWeight:'800'},duty:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.card,borderRadius:16,padding:14,marginTop:14},dot:{width:12,height:12,borderRadius:6},
stats:{flexDirection:'row',gap:10,marginBottom:14},stat:{flex:1,backgroundColor:C.card,borderWidth:2,borderColor:C.line,borderRadius:16,paddingVertical:14,alignItems:'center'},statOn:{borderColor:C.primary,backgroundColor:'#E1F5EA'},statNum:{fontSize:20,fontWeight:'900',color:C.text},statLabel:{fontSize:12,color:C.muted,marginTop:2},
jobCard:{backgroundColor:C.card,borderRadius:18,padding:16,marginBottom:14,elevation:3,shadowColor:'#000',shadowOpacity:0.08,shadowRadius:8},userRowTight:{flexDirection:'row',alignItems:'center',gap:12},status2:{color:C.primary,fontWeight:'800',fontSize:12,marginTop:2},jobText:{color:C.text,marginTop:12,fontSize:15},place:{flexDirection:'row',gap:6,marginTop:8},lineBtn:{flex:1,borderWidth:1,borderColor:C.primary,borderRadius:12,padding:12,alignItems:'center'},label:{fontSize:13,fontWeight:'800',color:C.muted,marginTop:14,marginBottom:-6},
note:{backgroundColor:'#E1F5EA',borderRadius:14,padding:14},noteBad:{backgroundColor:'#FDECEC'},check:{flexDirection:'row',alignItems:'center',gap:10,marginTop:12},upload:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:14,padding:12,marginTop:12},thumb:{width:56,height:56,borderRadius:10,backgroundColor:'#E1F5EA',alignItems:'center',justifyContent:'center'},photo:{width:'100%',height:220,borderRadius:12,backgroundColor:C.line,marginTop:10},
brand:{fontSize:26,fontWeight:'900',color:C.text,marginBottom:14},location:{flex:1,flexDirection:'row',alignItems:'center',gap:8},small:{fontSize:12,color:C.muted},
banner:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.dark,borderRadius:20,padding:20,marginTop:16},bannerTitle:{fontSize:20,fontWeight:'900',color:'#fff'},bannerText:{color:'#CFE6DD',lineHeight:20,marginTop:6},
cats:{flexDirection:'row',flexWrap:'wrap',rowGap:16},cat:{width:'25%',alignItems:'center'},catText:{fontSize:12,fontWeight:'700',color:C.text,marginTop:6,textAlign:'center'},
trust:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:'#E1F5EA',borderRadius:16,padding:16,marginTop:24},
title:{fontSize:24,fontWeight:'900',color:C.text,marginVertical:8},section:{fontSize:18,fontWeight:'800',marginTop:22,marginBottom:14,color:C.text},muted:{color:C.muted,lineHeight:20},bold:{fontWeight:'800',color:C.text,fontSize:15},price:{fontWeight:'900',color:C.text,marginTop:4,fontSize:16},
grid:{flexDirection:'row',flexWrap:'wrap',gap:10},card:{backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:16,padding:15,width:'23%',minWidth:75,alignItems:'center'},selectedCard:{borderColor:C.primary,borderWidth:2},icon:{fontSize:25},cardText:{fontWeight:'800',color:C.text,marginTop:6},
btn:{backgroundColor:C.primary,borderRadius:14,padding:16,alignItems:'center',marginTop:14},btnText:{color:'#fff',fontWeight:'900'},secondary:{padding:16,alignItems:'center'},secondaryText:{color:C.primary,fontWeight:'800'},outline:{borderWidth:1,borderColor:C.primary,borderRadius:14,padding:15,alignItems:'center',marginTop:8},
nav:{flexDirection:'row',backgroundColor:C.card,borderTopWidth:1,borderColor:C.line,paddingTop:8,paddingBottom:6},navItem:{flex:1,alignItems:'center'},navText:{fontSize:11,color:C.muted,fontWeight:'700'},active:{color:C.primary},
eta:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.primary,borderRadius:14,padding:14,marginVertical:10},etaTime:{color:'#fff',fontSize:20,fontWeight:'900'},etaSub:{color:'#fff'},
partnerHead:{backgroundColor:C.dark,paddingHorizontal:18,paddingTop:14,paddingBottom:20,borderBottomLeftRadius:24,borderBottomRightRadius:24},initials:{width:62,height:62,borderRadius:31,backgroundColor:'#fff',borderWidth:3,borderColor:C.accent,alignItems:'center',justifyContent:'center'},initialsText:{color:C.dark,fontSize:22,fontWeight:'900'},
metrics:{flexDirection:'row',backgroundColor:C.card,borderRadius:18,paddingVertical:16,marginBottom:14,elevation:2},metric:{flex:1,alignItems:'center',paddingHorizontal:6},metricNum:{color:C.text,fontSize:21,fontWeight:'900'},
group:{color:C.muted,fontSize:12,fontWeight:'900',letterSpacing:1,marginTop:12,marginBottom:8},panel:{backgroundColor:C.card,borderRadius:18,paddingHorizontal:14,paddingVertical:6,marginBottom:6,elevation:2},checkRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:10},
segment:{flexDirection:'row',backgroundColor:C.card,borderRadius:30,padding:4,marginVertical:12,borderWidth:1,borderColor:C.line},segItem:{flex:1,alignItems:'center',paddingVertical:10,borderRadius:26},segOn:{backgroundColor:C.primary},segText:{color:C.muted,fontWeight:'800'},
signOut:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:8,paddingVertical:14,marginTop:14,borderRadius:14,borderWidth:1,borderColor:'#F3C6C2',backgroundColor:C.card},
earnCard:{backgroundColor:C.dark,borderRadius:20,padding:22,marginBottom:14},earnSub:{color:'#CFE8DC'},earnBig:{color:'#fff',fontSize:40,fontWeight:'900'},chart:{flexDirection:'row',alignItems:'flex-end',backgroundColor:C.card,borderRadius:18,padding:12,marginBottom:6,elevation:2},barCol:{flex:1,alignItems:'center',gap:4},bar:{width:18,borderRadius:6,backgroundColor:C.primary},barNum:{color:C.text,fontSize:10,fontWeight:'800'},line:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.card,borderRadius:14,padding:12,marginBottom:10},
call:{flexDirection:'row',gap:8,justifyContent:'center',alignItems:'center',backgroundColor:C.primary,borderRadius:14,paddingVertical:13,marginTop:10},readonly:{color:C.muted,paddingVertical:8},
workCard:{backgroundColor:C.card,borderRadius:18,padding:16,marginBottom:14,elevation:2},verified:{flexDirection:'row',alignItems:'center',gap:4,marginTop:2},verifiedText:{color:C.primary,fontSize:12,fontWeight:'800'},bigPrice:{color:C.text,fontSize:20,fontWeight:'900'},facts:{flexDirection:'row',justifyContent:'space-between',marginTop:12,marginBottom:4},
track:{flexDirection:'row',marginVertical:14},trackStep:{flex:1,alignItems:'center'},trackRow:{flexDirection:'row',alignItems:'center',alignSelf:'stretch'},trackBar:{flex:1,height:3,backgroundColor:C.line},trackDot:{width:18,height:18,borderRadius:9,backgroundColor:C.line,alignItems:'center',justifyContent:'center'},trackOn:{backgroundColor:C.primary},trackText:{fontSize:10,color:C.muted,marginTop:4},
booking:{backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:16,padding:17,marginBottom:12},status:{color:C.primary,fontWeight:'900',marginTop:10,textTransform:'capitalize'},
proCard:{backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:18,padding:14,marginTop:12,flexDirection:'row',alignItems:'center',gap:12},pill:{backgroundColor:C.primary,borderRadius:10,paddingHorizontal:14,paddingVertical:10},
backRow:{flexDirection:'row',alignItems:'center',gap:10},empty:{alignItems:'center',gap:14,marginTop:60},rowBetween:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
overlay:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#06221B88',justifyContent:'flex-end'},sheet:{backgroundColor:C.bg,borderTopLeftRadius:25,borderTopRightRadius:25,padding:22,paddingBottom:32},
actions:{flexDirection:'row',gap:10,marginTop:10},smallBtn:{flex:1,backgroundColor:C.primary,borderRadius:12,padding:12,alignItems:'center'},rejectBtn:{flex:1,borderWidth:1,borderColor:'#e7b0b0',borderRadius:12,padding:12,alignItems:'center'},rejectText:{color:'#b33a3a',fontWeight:'900'}})
