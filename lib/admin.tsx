import React,{useEffect,useState} from 'react'
import {Alert,Linking,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native'
import {supabase} from './supabase'

export function AdminHome(){
 const [d,setD]=useState<any>(null),[upi,setUpi]=useState(''),[err,setErr]=useState('')
 useEffect(()=>{load();loadUpi()},[])
 async function load(){const {data,error}=await supabase.rpc('admin_overview');if(error)setErr(error.message);else{setErr('');setD(data)}}
 async function loadUpi(){const {data}=await supabase.from('app_settings').select('upi_id').eq('id',1).maybeSingle();setUpi(data?.upi_id||'')}
 async function saveUpi(){if(!/^[\w.-]+@[\w.-]+$/.test(upi.trim()))return Alert.alert('UPI ID','Enter a valid UPI ID, like name@bank.');const {error}=await supabase.from('app_settings').update({upi_id:upi.trim()}).eq('id',1).select('id').single();Alert.alert(error?'UPI ID':'Saved',error?error.message:'Workers will pay to this UPI ID.')}
 function review(c:any,ok:boolean){Alert.alert(ok?'Approve payment':'Reject payment',ok?`Is ₹${c.amount} with UTR ${c.utr} in your bank account?`:'The worker will still owe this amount.',[{text:'No'},{text:'Yes',onPress:async()=>{const {error}=await supabase.rpc('review_claim',{p_id:c.id,p_ok:ok});if(error)Alert.alert('Payment',error.message);load()}}])}
 const box=(label:string,value:any)=><View style={s.stat} key={label}><Text style={s.big}>{value}</Text><Text style={s.small}>{label}</Text></View>
 return <View>
  {!!err&&<Text style={s.small}>{err}</Text>}
  {d&&<><View style={s.grid}>{[['Customers',d.customers],['Workers',d.workers],['Bookings',d.bookings],['Completed',d.completed],['Charges',`₹${d.charges}`],['Received',`₹${d.received}`]].map(([a,b]:any)=>box(a,b))}</View>
   <TouchableOpacity style={s.line} onPress={load}><Text style={s.link}>Refresh</Text></TouchableOpacity>
   <Text style={s.title}>Payments to check ({d.claims.length})</Text>
   {d.claims.map((c:any)=><View style={s.card} key={c.id}><Text style={s.bold}>{c.full_name||'Worker'}: ₹{c.amount}</Text><Text style={s.small}>UTR {c.utr} • {c.phone}</Text>
    <View style={s.actions}><TouchableOpacity style={s.btn} onPress={()=>review(c,true)}><Text style={s.btnText}>Approve</Text></TouchableOpacity><TouchableOpacity style={[s.btn,{backgroundColor:'#B3261E'}]} onPress={()=>review(c,false)}><Text style={s.btnText}>Reject</Text></TouchableOpacity></View></View>)}
   <Text style={s.title}>Workers who owe money ({d.dues.length})</Text>
   {d.dues.map((w:any)=><View style={s.card} key={w.id}><Text style={s.bold}>{w.full_name||'Worker'}: ₹{w.due}</Text>{!!w.phone&&<TouchableOpacity onPress={()=>Linking.openURL(`tel:${w.phone}`)}><Text style={s.link}>Call {w.phone}</Text></TouchableOpacity>}</View>)}
   <Text style={s.title}>Latest bookings</Text>
   {d.recent.map((r:any)=><View style={s.card} key={r.id}><Text style={s.bold}>{r.service_type} • {r.status}</Text><Text style={s.small}>{new Date(r.created_at).toLocaleString()}{r.final_price?` • ₹${r.final_price}`:''}</Text></View>)}</>}
  <Text style={s.title}>Company UPI ID</Text>
  <TextInput style={s.input} autoCapitalize="none" placeholder="name@bank" placeholderTextColor="#66756E" value={upi} onChangeText={setUpi}/>
  <TouchableOpacity style={s.save} onPress={saveUpi}><Text style={s.btnText}>Save UPI ID</Text></TouchableOpacity>
  <Text style={s.title}>Worker approvals</Text>
 </View>
}

const s=StyleSheet.create({grid:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:12},stat:{width:'31%',backgroundColor:'#063B2E',borderRadius:14,padding:12},big:{color:'#fff',fontSize:20,fontWeight:'900'},small:{color:'#7C8A84',fontSize:12,marginTop:2},line:{alignItems:'flex-end',paddingVertical:8},link:{color:'#0F8A4F',fontWeight:'800',marginTop:4},title:{fontSize:17,fontWeight:'900',color:'#14211C',marginTop:18,marginBottom:8},card:{backgroundColor:'#fff',borderRadius:14,padding:14,marginBottom:8},bold:{fontWeight:'800',color:'#14211C'},actions:{flexDirection:'row',gap:10,marginTop:10},btn:{flex:1,backgroundColor:'#0F8A4F',borderRadius:10,padding:12,alignItems:'center'},btnText:{color:'#fff',fontWeight:'800'},input:{borderWidth:1,borderColor:'#D8E0DC',borderRadius:12,padding:12,backgroundColor:'#fff',color:'#14211C'},save:{backgroundColor:'#0F8A4F',borderRadius:12,padding:14,alignItems:'center',marginTop:8}})
