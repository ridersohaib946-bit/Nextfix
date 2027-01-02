import React,{useState} from 'react'
import {Linking,Modal,ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'

const WEB='https://ridersohaib946-bit.github.io/Nextfix/'
const mail='Nextfixsupport.co@gmail.com'
const privacy=[
 ['What we collect','Name, phone, email, address, city, PIN code, gender if you give it, location, and booking details. Workers also give work details, ID document photos and a selfie.'],
 ['Why we use it','To create your account, find nearby workers, carry out bookings, show arrival time, verify workers and calculate dues.'],
 ['Who sees it','The customer and worker on a booking see the details needed to do the job, such as name, phone and address. NextFix admins can see account and verification details. We do not sell your data. Our database provider, Supabase, stores it for us. We may share it when the law requires.'],
 ['Your choices','You can edit your details, turn off location permission, or delete your account from Profile. To ask for your data or ID photos to be removed, email us. Some records may be kept where the law requires.']]
const customer=[
 ['Using NextFix','You must be 18 or older. Give correct details and treat workers with respect. NextFix connects you with independent workers.'],
 ['Payment','Pay the worker by cash or UPI after the work is done. Agree the work amount before work starts.'],
 ['Booking charge','A ₹29 booking charge is paid along with the work amount. It is free on your first booking while that offer is running.'],
 ['Cancellation and refunds','You can cancel before the worker starts the job. Cancelled bookings have no booking charge. NextFix does not collect money in the app, so ask us by email if you have a payment problem.']]
const pros=[
 ['Working with NextFix','You must be 18 or older and give true details and documents. You work as an independent professional. NextFix may reject or suspend an account.'],
 ['Commission and charges','NextFix takes 15% of the work amount of each completed job. You must also pass on any booking charge you collect. Enter the true amount.'],
 ['Paying dues','Pay your NextFix dues every 3 days. If you do not pay, your account may be suspended and NextFix may take legal action to recover the amount, as the law allows.'],
 ['Leaving','Pay all dues before you delete your account. Deleting it does not cancel money you owe.']]

export function Policies({worker,signup}:{worker?:boolean,signup?:boolean}){
 const open:string='',setOpen=(n:string)=>{if(n)Linking.openURL(WEB+(n==='Privacy Policy'?'privacy':worker?'worker-terms':'terms')+'.html')}
 const pages:any={'Privacy Policy':privacy,[worker?'Worker Terms':'Terms and Refunds']:worker?pros:customer}
 return <View>
  {signup?<Text style={s.note}>By continuing, you agree to our <Text style={s.linkText} onPress={()=>setOpen(worker?'Worker Terms':'Terms and Refunds')}>Terms & Conditions</Text> and <Text style={s.linkText} onPress={()=>setOpen('Privacy Policy')}>Privacy Policy</Text></Text>
  :Object.keys(pages).map(name=><TouchableOpacity key={name} style={s.row} onPress={()=>setOpen(name)}><Text style={s.rowText}>{name}</Text></TouchableOpacity>)}
  {!!open&&<Modal animationType="slide" onRequestClose={()=>setOpen('')}><SafeAreaView style={s.page}><ScrollView contentContainerStyle={{padding:20}}>
   <Text style={s.title}>{open}</Text>
   {pages[open].map(([head,text]:any)=><View key={head}><Text style={s.head}>{head}</Text><Text style={s.text}>{text}</Text></View>)}
   <Text style={s.head}>Contact</Text><Text style={s.text} selectable>NextFix: {mail}</Text>
   <TouchableOpacity style={s.close} onPress={()=>setOpen('')}><Text style={s.closeText}>Close</Text></TouchableOpacity>
  </ScrollView></SafeAreaView></Modal>}
 </View>
}

const s=StyleSheet.create({
 note:{fontSize:12,color:'#66756E',textAlign:'center',lineHeight:20,marginTop:16,paddingHorizontal:12},
 link:{alignItems:'center',paddingVertical:6},
 linkText:{color:'#0F8A4F',fontWeight:'800',textDecorationLine:'underline'},
 row:{paddingVertical:16,paddingHorizontal:20},
 rowText:{fontSize:16,color:'#14211C',fontWeight:'600'},
 page:{flex:1,backgroundColor:'#fff'},
 title:{fontSize:24,fontWeight:'900',color:'#14211C'},
 head:{fontSize:16,fontWeight:'800',color:'#14211C',marginTop:18},
 text:{fontSize:15,lineHeight:22,color:'#44534C',marginTop:6},
 close:{backgroundColor:'#0F8A4F',borderRadius:14,padding:15,alignItems:'center',marginTop:28},
 closeText:{color:'#fff',fontWeight:'800',fontSize:16}
})
