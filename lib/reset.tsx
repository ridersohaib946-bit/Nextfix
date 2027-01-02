import React,{useState} from 'react'
import {Alert,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native'
import {supabase} from './supabase'

export function ForgotPassword({email}:{email:string}){
 const [open,setOpen]=useState(false),[sent,setSent]=useState(false),[code,setCode]=useState(''),[pass,setPass]=useState(''),[busy,setBusy]=useState(false)
 async function send(){
  if(!/^\S+@\S+\.\S+$/.test(email.trim()))return Alert.alert('Email','Type your email in the box above first.')
  setBusy(true);const {error}=await supabase.auth.resetPasswordForEmail(email.trim());setBusy(false)
  if(error)Alert.alert('Reset password',error.message);else{setSent(true);Alert.alert('Code sent','Check your email and spam folder.')}}
 async function change(){
  if(!/^[0-9]{6,10}$/.test(code.trim()))return Alert.alert('Code','Enter the code from your email.')
  if(pass.length<8)return Alert.alert('Password','Use at least 8 characters.')
  setBusy(true);const a=await supabase.auth.verifyOtp({email:email.trim(),token:code.trim(),type:'recovery'})
  if(a.error){setBusy(false);return Alert.alert('Reset password',a.error.message)}
  const b=await supabase.auth.updateUser({password:pass});setBusy(false)
  Alert.alert(b.error?'Reset password':'Saved',b.error?b.error.message:'Your password is changed.')}
 if(!open)return <TouchableOpacity style={s.link} onPress={()=>setOpen(true)}><Text style={s.linkText}>Forgot password?</Text></TouchableOpacity>
 return <View style={s.box}>
  {sent&&<><TextInput style={s.input} placeholder="Code from email" placeholderTextColor="#66756E" keyboardType="number-pad" maxLength={10} value={code} onChangeText={setCode}/>
   <TextInput style={s.input} placeholder="New password" placeholderTextColor="#66756E" secureTextEntry autoCapitalize="none" value={pass} onChangeText={setPass}/>
   <TouchableOpacity style={s.btn} disabled={busy} onPress={change}><Text style={s.btnText}>{busy?'Please wait…':'Change password'}</Text></TouchableOpacity></>}
  <TouchableOpacity style={s.link} disabled={busy} onPress={send}><Text style={s.linkText}>{sent?'Send a new code':'Email me a reset code'}</Text></TouchableOpacity>
 </View>
}

const s=StyleSheet.create({box:{marginTop:10},link:{alignItems:'center',paddingVertical:12},linkText:{color:'#0F8A4F',fontWeight:'800'},input:{borderWidth:1,borderColor:'#D8E0DC',borderRadius:12,padding:14,marginTop:10,backgroundColor:'#fff',color:'#14211C'},btn:{backgroundColor:'#0F8A4F',borderRadius:12,padding:14,alignItems:'center',marginTop:10},btnText:{color:'#fff',fontWeight:'800'}})
