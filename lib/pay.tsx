import React,{useEffect,useState} from 'react'
import {Alert,Linking,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native'
import {supabase} from './supabase'

export function PayCompany({due}:{due:number}){
 const [upi,setUpi]=useState(''),[utr,setUtr]=useState(''),[last,setLast]=useState<any>(null),[busy,setBusy]=useState(false),[off,setOff]=useState(false)
 useEffect(()=>{load()},[due])
 async function load(){
  supabase.rpc('my_block').then(({data})=>setOff(!!data))
  const a=await supabase.from('app_settings').select('upi_id').eq('id',1).maybeSingle();setUpi(a.data?.upi_id||'')
  const {data:u}=await supabase.auth.getUser()
  const c=await supabase.from('payment_claims').select('amount,status').eq('professional_id',u.user?.id).order('created_at',{ascending:false}).limit(1);setLast(c.data?.[0]||null)}
 function open(){Linking.openURL(`upi://pay?pa=${encodeURIComponent(upi)}&pn=NextFix&am=${due}&cu=INR&tn=NextFix%20dues`).catch(()=>Alert.alert('UPI','No UPI app opened. Pay to the UPI ID shown.'))}
 async function send(){
  if(!/^[0-9]{12}$/.test(utr.trim()))return Alert.alert('UTR number','Enter the 12 digit UTR from your payment receipt.')
  setBusy(true);const {error}=await supabase.from('payment_claims').insert({amount:due,utr:utr.trim()});setBusy(false)
  if(error)Alert.alert('Payment',error.message);else{setUtr('');Alert.alert('Sent','NextFix will check your payment.');load()}}
 if(last?.status==='pending')return <View style={s.box}><Text style={s.head}>Payment of ₹{last.amount} is being checked</Text></View>
 if(due<=0)return null
 return <View style={s.box}>
  <Text style={s.head}>Pay NextFix ₹{due}</Text>
  {off&&<Text style={s.bad}>New jobs are paused. Pay your dues to start again.</Text>}
  {last?.status==='rejected'&&<Text style={s.bad}>Your last payment was not confirmed. Check the UTR or email support.</Text>}
  {!upi?<Text style={s.text}>The company UPI ID is not set yet.</Text>:<>
   <Text style={s.text} selectable>UPI ID: {upi}</Text>
   <TouchableOpacity style={s.btn} onPress={open}><Text style={s.btnText}>Pay with UPI app</Text></TouchableOpacity>
   <TextInput style={s.input} placeholder="12 digit UTR after paying" placeholderTextColor="#66756E" keyboardType="number-pad" maxLength={12} value={utr} onChangeText={setUtr}/>
   <TouchableOpacity style={s.btn} disabled={busy} onPress={send}><Text style={s.btnText}>{busy?'Sending…':'I have paid'}</Text></TouchableOpacity></>}
 </View>
}

const s=StyleSheet.create({box:{backgroundColor:'#fff',borderRadius:18,padding:16,marginBottom:14},head:{fontSize:17,fontWeight:'900',color:'#14211C'},text:{color:'#44534C',marginTop:8},bad:{color:'#B3261E',marginTop:8},btn:{backgroundColor:'#0F8A4F',borderRadius:12,padding:14,alignItems:'center',marginTop:10},btnText:{color:'#fff',fontWeight:'800'},input:{borderWidth:1,borderColor:'#D8E0DC',borderRadius:12,padding:12,marginTop:10,color:'#14211C'}})
