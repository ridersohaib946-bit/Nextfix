import React,{useState} from 'react'
import {Linking,Modal,ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'

const WEB='https://ridersohaib946-bit.github.io/Nextfix/'
const mail='Nextfixsupport.co@gmail.com'
const privacy=[
 ['Last updated: 2 January 2027','Your privacy matters to NextFix ("NextFix", "we", "us"). This Policy explains what information we collect when you use the NextFix app, why we need it, who can see it and what choices you have. "You" means a customer or a worker.'],
 ['1. Your acceptance','By creating an account or using NextFix, you agree to the collection and use of information as described here. If you do not agree, please do not use the app.'],
 ['2. Information you give us','Account: name, email and mobile number. Your password is handled by our sign-in provider and we cannot read it. Profile: other phone number, gender, city, PIN code and address. Bookings: service, problem description, address and amount. Workers: business name, experience, service area, rate, ID type and number details you enter, ID photos and a selfie. Payments of dues: amount and UTR number.'],
 ['3. Location','With your permission, we read your location to fill your address, find nearby workers, give directions and estimate arrival time. You can turn this off in your phone settings. Some features may then not work.'],
 ['4. How we use information','To run your account, connect customers with workers, manage bookings, verify workers, calculate commission and dues, give support, prevent fraud and misuse, and meet legal duties.'],
 ['5. Who can see it','A customer and the assigned worker see the details needed for the job. Customers may see a worker\'s business name, rating and rate. NextFix admins can see account, booking, payment and verification details. We do not sell your information or show third-party ads.'],
 ['6. Service providers and authorities','Supabase stores our data and handles sign-in. Your phone\'s location, map and UPI apps follow their own privacy policies. We may disclose information when the law, a court or a government authority requires it.'],
 ['7. Security','Data travels over an encrypted connection and access is restricted by account. ID photos are kept in private storage. No system is completely secure, so keep your password private.'],
 ['8. How long we keep it','We keep information while your account is active and as long as needed for bookings, dues, disputes and legal duties.'],
 ['9. Your rights','You can view and edit your details, withdraw location permission, ask for a copy or correction of your data, ask us to erase it, or delete your account from Profile. Email us to ask for ID photos to be removed. Some records may be retained where the law requires.'],
 ['10. Children','NextFix is only for people aged 18 or older. We do not knowingly collect information from children.'],
 ['11. Changes','We may update this Policy. The new version will appear in the app with a new date.'],
 ['12. Complaints','Email us with your concern. We aim to reply within 7 days and to resolve it within 30 days.']]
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
