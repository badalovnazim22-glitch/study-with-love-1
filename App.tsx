import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Tab = 'home' | 'lessons' | 'quiz' | 'diary' | 'timer';
const lavender = '#8C79D8';
const ink = '#29263A';
const muted = '#89869B';
const tabs: { id: Tab; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { id: 'home', icon: 'home-outline', label: 'Главная' },
  { id: 'lessons', icon: 'book-outline', label: 'Уроки' },
  { id: 'quiz', icon: 'sparkles-outline', label: 'Викторина' },
  { id: 'diary', icon: 'journal-outline', label: 'Дневник' },
  { id: 'timer', icon: 'timer-outline', label: 'Таймер' },
];

function Tile({ icon, title, subtitle, tint = '#F0ECFF', onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string; tint?: string; onPress: () => void }) {
  return <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={styles.tile}>
    <View style={[styles.tileIcon, { backgroundColor: tint }]}><Ionicons name={icon} size={21} color={lavender} /></View>
    <View style={{ flex: 1 }}><Text style={styles.tileTitle}>{title}</Text><Text style={styles.tileSub}>{subtitle}</Text></View>
    <Ionicons name="chevron-forward" size={17} color="#B8B3C8" />
  </TouchableOpacity>;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [done, setDone] = useState(2);
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [note, setNote] = useState('Сегодня я сделал небольшой шаг к своей цели.');
  const time = useMemo(() => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`, [seconds]);
  const title = tabs.find(t => t.id === tab)?.label ?? 'Главная';

  const content = () => {
    if (tab === 'home') return <>
      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>ТВОЁ ПРОСТРАНСТВО РОСТА</Text>
          <Text style={styles.heroTitle}>Учись в своём{ '\n' }ритме.</Text>
          <Text style={styles.heroSub}>Маленькие шаги каждый день дают большие результаты.</Text>
        </View>
        <View style={styles.heroOrb}><Ionicons name="flower-outline" size={44} color="#FFFFFF" /></View>
      </View>
      <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Твой прогресс</Text><Text style={styles.sectionHint}>Эта неделя</Text></View>
      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.statNum}>7</Text><Text style={styles.statLabel}>дней подряд</Text><Ionicons name="flame-outline" size={17} color="#E5A45E" /></View>
        <View style={styles.stat}><Text style={styles.statNum}>{done + 4}</Text><Text style={styles.statLabel}>уроков</Text><Ionicons name="book-outline" size={17} color={lavender} /></View>
        <View style={styles.stat}><Text style={styles.statNum}>2.5ч</Text><Text style={styles.statLabel}>фокус</Text><Ionicons name="time-outline" size={17} color="#72A99A" /></View>
      </View>
      <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Твой учебный мир</Text><Text style={styles.sectionHint}>Открывай и изучай</Text></View>
      <Tile icon="calendar-outline" title="Планировщик" subtitle="Поставь цели на сегодня" onPress={() => setTab('lessons')} />
      <Tile icon="school-outline" title="Мои уроки" subtitle="Продолжи обучение" onPress={() => setTab('lessons')} tint="#EAF4F1" />
      <Tile icon="sparkles-outline" title="Викторина" subtitle="Математика и английский" onPress={() => setTab('quiz')} tint="#FFF2E8" />
      <Tile icon="journal-outline" title="Дневник" subtitle="Запиши свои мысли" onPress={() => setTab('diary')} tint="#FCEEF4" />
    </>;
    if (tab === 'lessons') return <>
      <View style={styles.pageIntro}><Text style={styles.pageTitle}>Твой план</Text><Text style={styles.pageSub}>Каждый урок приближает к цели.</Text></View>
      <View style={styles.progressCard}><Text style={styles.cardLabel}>ПРОГРЕСС СЕГОДНЯ</Text><Text style={styles.progressBig}>{done} из 5 задач</Text><View style={styles.track}><View style={[styles.fill, { width: `${done * 20}%` }]} /></View></View>
      {['Повторить английские слова', 'Решить задачи по математике', 'Прочитать 10 страниц', 'Сделать конспект', 'Повторить материал'].map((x, i) => <TouchableOpacity key={x} style={styles.checkRow} onPress={() => setDone(v => Math.max(0, Math.min(5, v + (i < done ? -1 : 1))))}><View style={[styles.check, i < done && styles.checked]}>{i < done && <Ionicons name="checkmark" size={15} color="#fff" />}</View><Text style={[styles.checkText, i < done && styles.strike]}>{x}</Text></TouchableOpacity>)}
    </>;
    if (tab === 'quiz') return <>
      <View style={styles.pageIntro}><Text style={styles.pageTitle}>Время проверить себя</Text><Text style={styles.pageSub}>Короткая практика — уверенный результат.</Text></View>
      <View style={styles.quizCard}><View style={styles.quizBadge}><Ionicons name="calculator-outline" size={20} color={lavender} /></View><Text style={styles.cardLabel}>МАТЕМАТИКА · ЛЁГКИЙ УРОВЕНЬ</Text><Text style={styles.question}>Сколько будет 8 × 7?</Text>{[54, 56, 64, 48].map((n, i) => <TouchableOpacity key={n} onPress={() => setAnswer(i)} style={[styles.answer, answer === i && (i === 1 ? styles.answerGood : styles.answerBad)]}><Text style={styles.answerText}>{n}</Text>{answer === i && <Ionicons name={i === 1 ? 'checkmark-circle' : 'close-circle'} size={19} color={i === 1 ? '#4B9C7B' : '#D87986'} />}</TouchableOpacity>)}{answer !== null && <Text style={styles.feedback}>{answer === 1 ? 'Верно! Отличная работа.' : 'Попробуй ещё раз — правильный ответ 56.'}</Text>}<TouchableOpacity style={styles.primaryButton} onPress={() => setAnswer(null)}><Text style={styles.primaryText}>Новый вопрос</Text></TouchableOpacity></View>
    </>;
    if (tab === 'diary') return <>
      <View style={styles.pageIntro}><Text style={styles.pageTitle}>Твои заметки</Text><Text style={styles.pageSub}>Сохраняй идеи, мысли и маленькие победы.</Text></View>
      <View style={styles.noteCard}><Text style={styles.cardLabel}>ЗАПИСЬ НА СЕГОДНЯ</Text><Text style={styles.noteText}>{note}</Text><Text style={styles.noteDate}>9 декабря · Среда</Text></View>
      <Text style={styles.sectionTitle}>Памятка дня</Text><Text style={styles.pageSub}>Не обязательно быть идеальным. Важно продолжать.</Text>
    </>;
    return <>
      <View style={styles.pageIntro}><Text style={styles.pageTitle}>Время фокуса</Text><Text style={styles.pageSub}>Один спокойный отрезок — одна большая задача.</Text></View>
      <View style={styles.timerCard}><View style={styles.timerRing}><Text style={styles.timerValue}>{time}</Text><Text style={styles.timerCaption}>ФОКУС-СЕССИЯ</Text></View><TouchableOpacity style={styles.primaryButton} onPress={() => setRunning(v => !v)}><Ionicons name={running ? 'pause' : 'play'} size={17} color="#fff" /><Text style={styles.primaryText}>{running ? 'Пауза' : 'Начать фокус'}</Text></TouchableOpacity><TouchableOpacity onPress={() => { setSeconds(1500); setRunning(false); }}><Text style={styles.reset}>Сбросить таймер</Text></TouchableOpacity></View>
    </>;
  };

  return <SafeAreaView style={styles.safe}><StatusBar barStyle="dark-content" backgroundColor="#F8F7FC" />
    <View style={styles.topbar}><View><Text style={styles.brand}>Study with Love</Text><Text style={styles.greeting}>{tab === 'home' ? 'СРЕДА, 9 ДЕКАБРЯ' : title.toUpperCase()}</Text></View><TouchableOpacity style={styles.avatar}><Ionicons name="person-outline" size={20} color={lavender} /></TouchableOpacity></View>
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{content()}</ScrollView>
    <View style={styles.nav}>{tabs.map(t => <TouchableOpacity key={t.id} style={styles.navItem} onPress={() => setTab(t.id)}><View style={[styles.navIcon, tab === t.id && styles.navActive]}><Ionicons name={t.icon} size={22} color={tab === t.id ? lavender : '#A8A4B5'} /></View></TouchableOpacity>)}</View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#F8F7FC'},topbar:{paddingHorizontal:22,paddingTop:12,paddingBottom:15,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},brand:{fontSize:21,fontWeight:'800',color:ink,letterSpacing:-0.7},greeting:{fontSize:9,fontWeight:'700',letterSpacing:1.5,color:muted,marginTop:4},avatar:{width:42,height:42,borderRadius:15,backgroundColor:'#EEEAFB',alignItems:'center',justifyContent:'center'},scroll:{paddingHorizontal:20,paddingBottom:24},hero:{backgroundColor:'#8977D2',borderRadius:26,padding:22,minHeight:190,flexDirection:'row',alignItems:'center',overflow:'hidden',marginBottom:25},eyebrow:{fontSize:8,fontWeight:'800',letterSpacing:1.4,color:'#E7E1FF'},heroTitle:{fontSize:30,lineHeight:34,fontWeight:'800',color:'#fff',letterSpacing:-1,marginTop:12},heroSub:{fontSize:11,lineHeight:17,color:'#E9E4FF',marginTop:9,maxWidth:205},heroOrb:{width:76,height:76,borderRadius:28,backgroundColor:'rgba(255,255,255,0.17)',alignItems:'center',justifyContent:'center',transform:[{rotate:'-9deg'}]},sectionRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:13,marginTop:3},sectionTitle:{fontSize:17,fontWeight:'800',color:ink,letterSpacing:-0.4},sectionHint:{fontSize:10,color:muted},stats:{flexDirection:'row',gap:9,marginBottom:26},stat:{flex:1,backgroundColor:'#fff',borderRadius:19,padding:13,minHeight:103,justifyContent:'space-between',borderWidth:1,borderColor:'#F0EEF5'},statNum:{fontSize:23,fontWeight:'800',color:ink},statLabel:{fontSize:10,color:muted},tile:{backgroundColor:'#fff',borderRadius:18,padding:13,marginBottom:10,flexDirection:'row',alignItems:'center',gap:12,borderWidth:1,borderColor:'#F0EEF5',minHeight:72},tileIcon:{width:43,height:43,borderRadius:14,alignItems:'center',justifyContent:'center'},tileTitle:{fontSize:13,fontWeight:'700',color:ink},tileSub:{fontSize:10,color:muted,marginTop:4},pageIntro:{marginTop:12,marginBottom:22},pageTitle:{fontSize:27,fontWeight:'800',color:ink,letterSpacing:-0.9},pageSub:{fontSize:12,color:muted,marginTop:7,lineHeight:18},progressCard:{backgroundColor:'#fff',borderRadius:22,padding:19,marginBottom:17,borderWidth:1,borderColor:'#F0EEF5'},cardLabel:{fontSize:9,fontWeight:'800',letterSpacing:1.2,color:muted},progressBig:{fontSize:22,fontWeight:'800',color:ink,marginTop:12,marginBottom:14},track:{height:7,backgroundColor:'#F0EDF8',borderRadius:10,overflow:'hidden'},fill:{height:7,backgroundColor:lavender,borderRadius:10},checkRow:{backgroundColor:'#fff',borderRadius:16,padding:16,marginBottom:9,flexDirection:'row',alignItems:'center',gap:12},check:{width:22,height:22,borderRadius:8,borderWidth:1.5,borderColor:'#D8D3E7'},checked:{backgroundColor:lavender,borderColor:lavender,alignItems:'center',justifyContent:'center'},checkText:{fontSize:12,color:ink,fontWeight:'600'},strike:{color:'#A8A4B5',textDecorationLine:'line-through'},quizCard:{backgroundColor:'#fff',borderRadius:24,padding:19,borderWidth:1,borderColor:'#F0EEF5'},quizBadge:{width:42,height:42,borderRadius:14,backgroundColor:'#F0ECFF',alignItems:'center',justifyContent:'center',marginBottom:16},question:{fontSize:22,fontWeight:'800',color:ink,marginTop:13,marginBottom:16},answer:{height:48,borderRadius:14,borderWidth:1,borderColor:'#EFEDF4',marginBottom:9,paddingHorizontal:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},answerText:{fontSize:14,fontWeight:'700',color:ink},answerGood:{backgroundColor:'#EDF8F2',borderColor:'#A9D9BF'},answerBad:{backgroundColor:'#FFF1F1',borderColor:'#EBC0C0'},feedback:{fontSize:11,color:muted,marginVertical:6},primaryButton:{backgroundColor:lavender,borderRadius:15,minHeight:48,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,marginTop:12},primaryText:{fontSize:12,fontWeight:'800',color:'#fff'},noteCard:{backgroundColor:'#fff',borderRadius:22,padding:20,minHeight:170,justifyContent:'space-between',marginBottom:23,borderWidth:1,borderColor:'#F0EEF5'},noteText:{fontSize:17,lineHeight:26,color:ink,fontWeight:'600',marginTop:22},noteDate:{fontSize:10,color:muted,marginTop:20},timerCard:{backgroundColor:'#fff',borderRadius:26,padding:22,alignItems:'center',borderWidth:1,borderColor:'#F0EEF5'},timerRing:{width:220,height:220,borderRadius:110,borderWidth:9,borderColor:'#EDE8FC',alignItems:'center',justifyContent:'center',marginVertical:18},timerValue:{fontSize:43,fontWeight:'800',letterSpacing:-1.5,color:ink},timerCaption:{fontSize:9,letterSpacing:1.4,fontWeight:'800',color:muted,marginTop:7},reset:{fontSize:11,color:muted,marginTop:18},nav:{height:70,backgroundColor:'#fff',borderTopWidth:1,borderTopColor:'#F0EEF5',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:10},navItem:{flex:1,alignItems:'center',justifyContent:'center',height:'100%'},navIcon:{width:49,height:42,alignItems:'center',justifyContent:'center',borderRadius:15},navActive:{backgroundColor:'#F0ECFF'}
});