import React,{useEffect,useState} from 'react'
import {StyleSheet,Text,View} from 'react-native'
import {supabase} from './supabase'
import {PayCompany} from './pay'

export function Wallet({done}:{done:any[]}){
 const [paid,setPaid]=useState<number|null>(null)
 useEffect(()=>{supabase.from('wallet_payments').select('amount').then(({data,error})=>{if(!error)setPaid((data||[]).reduce((t:number,r:any)=>t+Number(r.amount),0))})},[done])
 const jobs=done.filter(r=>r.status==='completed'),now=new Date()
 const month=jobs.filter(r=>{const d=new Date(r.completed_at||r.created_at);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()})
 const earned=month.reduce((t,r)=>t+Number(r.final_price??r.estimated_price??0),0)
 const charges=jobs.reduce((t,r)=>t+Number(r.commission||0)+Number(r.booking_fee||0),0)
 const due=paid===null?null:Math.max(0,Math.round((charges-paid)*100)/100)
 return <><View style={s.row}>
  <View style={s.card}><Text style={s.small}>Earned this month</Text><Text style={s.big}>₹{earned}</Text><Text style={s.small}>{month.length} jobs</Text></View>
  <View style={s.card}><Text style={s.small}>To pay NextFix</Text><Text style={s.big}>{due===null?'…':`₹${due}`}</Text><Text style={s.small}>Pay every 3 days</Text></View>
 </View>
 {due!==null&&<PayCompany due={due}/>}
 <Text style={s.warn}>Pay your NextFix dues every 3 days. If you do not pay, your account may be suspended and NextFix may take legal action to recover the amount.</Text></>
}

const s=StyleSheet.create({warn:{color:'#B3261E',backgroundColor:'#FDECEC',borderRadius:12,padding:12,marginBottom:14,fontSize:13,lineHeight:19},row:{flexDirection:'row',gap:12,marginBottom:14},card:{flex:1,backgroundColor:'#063B2E',borderRadius:18,padding:16},small:{color:'#CDE5DA',fontSize:13,marginTop:4},big:{color:'#fff',fontSize:28,fontWeight:'900',marginTop:4}})
