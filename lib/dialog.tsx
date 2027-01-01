import React,{useEffect,useState} from 'react'
import {Alert,Modal,StyleSheet,Text,TouchableOpacity,View} from 'react-native'
import {MaterialCommunityIcons as Icon} from '@expo/vector-icons'

export function DialogHost(){
 const [queue,setQueue]=useState<any[]>([])
 useEffect(()=>{const old=Alert.alert;Alert.alert=(title:string,message?:string,buttons?:any[])=>setQueue(q=>[...q,{title,message,buttons:buttons?.length?buttons:[{text:'OK'}]}]);return()=>{Alert.alert=old}},[])
 const d=queue[0]
 if(!d)return null
 const good=/deleted|saved|sent|submitted|done/i.test(d.title),bad=!good&&/delete|cancel|decline|sign out/i.test(d.title)
 const color=bad?'#D64545':'#0F8A4F'
 function press(b:any){if(d.closed)return;d.closed=true;setQueue(q=>q.slice(1));b.onPress?.()}
 return <Modal transparent animationType="fade" statusBarTranslucent onRequestClose={()=>d.buttons.length>1?setQueue(q=>q.slice(1)):press(d.buttons[0])}>
  <View style={s.shade}><View style={s.card}>
   <View style={[s.circle,{backgroundColor:bad?'#FDECEC':'#E1F5EA'}]}><Icon name={good?'check-bold':bad?'alert-outline':'information-outline'} size={34} color={color}/></View>
   <Text style={s.title}>{d.title}</Text>
   {!!d.message&&<Text style={s.message}>{d.message}</Text>}
   {[...d.buttons].reverse().map((b:any,i:number)=><TouchableOpacity key={b.text} style={[s.button,{backgroundColor:i===0?color:'#EEF2F0'}]} onPress={()=>press(b)}><Text style={[s.label,{color:i===0?'#fff':'#14211C'}]}>{b.text}</Text></TouchableOpacity>)}
  </View></View>
 </Modal>
}

const s=StyleSheet.create({
 shade:{flex:1,backgroundColor:'rgba(4,30,22,0.65)',justifyContent:'center',padding:28},
 card:{backgroundColor:'#fff',borderRadius:24,padding:24,alignItems:'center'},
 circle:{width:68,height:68,borderRadius:34,alignItems:'center',justifyContent:'center',marginBottom:16},
 title:{fontSize:20,fontWeight:'900',color:'#14211C',textAlign:'center'},
 message:{fontSize:15,lineHeight:22,color:'#66756E',textAlign:'center',marginTop:8},
 button:{alignSelf:'stretch',borderRadius:14,paddingVertical:14,alignItems:'center',marginTop:12},
 label:{fontSize:16,fontWeight:'800'}
})
