import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Clipboard from 'expo-clipboard';

type Tab = 'home' | 'lessons' | 'quiz' | 'diary' | 'timer' | 'settings' | 'achievements' | 'atmosphere' | 'exam';
type ThemeName = 'lavender' | 'dark' | 'gold' | 'rose';
const palettes = {
  lavender: { bg:'#F6F3FC', card:'#FFFFFF', ink:'#252033', muted:'#817A91', accent:'#7964B5', soft:'#EEE8FA', line:'#E3DCEF' },
  dark: { bg:'#191720', card:'#25222D', ink:'#F4F0FA', muted:'#B3AABD', accent:'#B7A6E8', soft:'#332C46', line:'#49415D' },
  gold: { bg:'#F4F0E7', card:'#FFFEFA', ink:'#29251E', muted:'#827969', accent:'#94703B', soft:'#ECE4D3', line:'#E0D8C8' },
  rose: { bg:'#F7F1EF', card:'#FFFCFA', ink:'#302522', muted:'#917F79', accent:'#A66E67', soft:'#F0E2DE', line:'#E8DAD5' }
};
const nav: {id:Tab; icon:keyof typeof Ionicons.glyphMap; label:string}[] = [
  {id:'home',icon:'home-outline',label:'Главная'},
  {id:'lessons',icon:'book-outline',label:'Уроки'},
  {id:'quiz',icon:'trophy-outline',label:'Викторина'},
  {id:'diary',icon:'journal-outline',label:'Дневник'},
  {id:'timer',icon:'timer-outline',label:'Таймер'}
];
type QuizQuestion = { q:string; options:string[]; correct:number; hint:string };
const quizBank: Record<string, QuizQuestion[]> = {
  'Математика-Лёгкий': [
    {q:'Сколько будет 7 + 5?',options:['10','11','12','13'],correct:2,hint:'Сложи семь и пять.'},
    {q:'Сколько будет 9 − 4?',options:['3','4','5','6'],correct:2,hint:'От девяти отними четыре.'},
    {q:'Сколько будет 3 × 4?',options:['7','10','12','14'],correct:2,hint:'Три раза по четыре.'},
    {q:'Чему равна половина 18?',options:['6','8','9','12'],correct:2,hint:'Раздели 18 на две равные части.'}
  ],
  'Математика-Средний': [
    {q:'Сколько будет 12 × 8?',options:['86','92','96','108'],correct:2,hint:'Умножь 10 на 8 и 2 на 8.'},
    {q:'Реши: 144 ÷ 12',options:['10','11','12','14'],correct:2,hint:'Какое число при умножении на 12 даёт 144?'},
    {q:'Сколько градусов в прямом угле?',options:['45°','90°','120°','180°'],correct:1,hint:'Прямой угол — половина развёрнутого.'},
    {q:'Найди 25% от 80',options:['10','15','20','25'],correct:2,hint:'25% — это четверть числа.'}
  ],
  'Математика-Сложный': [
    {q:'Реши уравнение: 3x + 7 = 22',options:['3','4','5','6'],correct:2,hint:'Сначала вычти 7, затем раздели на 3.'},
    {q:'Площадь квадрата со стороной 9 см?',options:['18 см²','36 см²','72 см²','81 см²'],correct:3,hint:'Площадь квадрата — сторона умножить на себя.'},
    {q:'Чему равен √169?',options:['11','12','13','14'],correct:2,hint:'13 × 13 = ?'},
    {q:'Если x/5 = 7, чему равен x?',options:['30','35','40','45'],correct:1,hint:'Умножь обе части равенства на 5.'}
  ],
  'Английский-Лёгкий': [
    {q:'Как переводится слово “Книга”?',options:['Apple','Book','House','Water'],correct:1,hint:'Это слово начинается на B.'},
    {q:'Выбери перевод слова “Кошка”',options:['Dog','Bird','Cat','Fish'],correct:2,hint:'Домашнее животное, которое говорит meow.'},
    {q:'Что означает “Apple”?',options:['Яблоко','Апельсин','Груша','Слива'],correct:0,hint:'Фрукт, часто красный или зелёный.'},
    {q:'Как сказать “Спасибо”?',options:['Please','Sorry','Hello','Thank you'],correct:3,hint:'Вежливая фраза благодарности.'}
  ],
  'Английский-Средний': [
    {q:'Выбери правильный перевод “Careful”',options:['Осторожный','Весёлый','Уставший','Громкий'],correct:0,hint:'Так говорят, когда нужно быть внимательным.'},
    {q:'Что означает “Improve”?',options:['Забывать','Улучшать','Объяснять','Сравнивать'],correct:1,hint:'Сделать что-то лучше.'},
    {q:'Выбери прошедшую форму “Go”',options:['Goed','Gone','Went','Going'],correct:2,hint:'Неправильный глагол.'},
    {q:'Что означает “Although”?',options:['Потому что','Хотя','Поэтому','Пока'],correct:1,hint:'Союз, выражающий противопоставление.'}
  ],
  'Английский-Сложный': [
    {q:'Выбери синоним слова “Reliable”',options:['Dependable','Ordinary','Curious','Narrow'],correct:0,hint:'Тот, на кого можно положиться.'},
    {q:'Что означает “To postpone”?',options:['Отменить','Перенести на позже','Ускорить','Предупредить'],correct:1,hint:'Отложить событие на другое время.'},
    {q:'Выбери правильную форму: “If I ___ you…”',options:['am','was','were','be'],correct:2,hint:'Условное предложение второго типа.'},
    {q:'Что означает “Nevertheless”?',options:['Кроме того','Тем не менее','Например','В итоге'],correct:1,hint:'Синоним “however”.'}
  ]
};


const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);
function MotionTouchable(props: React.ComponentProps<typeof TouchableOpacity>) {
  const scale = useRef(new Animated.Value(1)).current;
  const { onPressIn, onPressOut, style, ...rest } = props;
  return <AnimatedTouchable {...rest} style={[style, { transform: [{ scale }] }]}
    onPressIn={(event) => { Animated.spring(scale, { toValue: 0.965, speed: 28, bounciness: 5, useNativeDriver: true }).start(); onPressIn?.(event); }}
    onPressOut={(event) => { Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 6, useNativeDriver: true }).start(); onPressOut?.(event); }} />;
}


function AnimatedReveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const offset = useRef(new Animated.Value(10)).current;
  const scale = useRef(new Animated.Value(0.98)).current;
  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 360, delay, useNativeDriver: true }),
      Animated.spring(offset, { toValue: 0, speed: 20, bounciness: 3, delay, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, speed: 20, bounciness: 3, delay, useNativeDriver: true })
    ]);
    animation.start();
    return () => animation.stop();
  }, [delay, opacity, offset, scale]);
  return <Animated.View style={{ opacity, transform: [{ translateY: offset }, { scale }] }}>{children}</Animated.View>;
}

function AnimatedProgress({ progress, color, trackColor, style }: { progress: number; color: string; trackColor: string; style?: any }) {
  const animated = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(animated, { toValue: Math.max(0, Math.min(100, progress)), duration: 650, useNativeDriver: false }).start();
  }, [animated, progress]);
  const width = animated.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  return <View style={[{ height: 7, borderRadius:15, overflow: 'hidden', backgroundColor: trackColor }, style]}>
    <Animated.View style={{ height: '100%', width, borderRadius:15, backgroundColor: color }} />
  </View>;
}

export default function App() {
  const [tab,setTab]=useState<Tab>('home');
  const screenFade = useRef(new Animated.Value(1)).current;
  const screenOffset = useRef(new Animated.Value(0)).current;
  const timerPulse = useRef(new Animated.Value(1)).current;
  const quizFade = useRef(new Animated.Value(1)).current;
  const quizOffset = useRef(new Animated.Value(0)).current;
  const [theme,setTheme]=useState<ThemeName>('lavender');
  const c=palettes[theme];
  const [tasks,setTasks]=useState([true,true,false,false,false]);
  const [answer,setAnswer]=useState<number|null>(null);
  const [questionIndex,setQuestionIndex]=useState(0);
  const [quizScore,setQuizScore]=useState(0);
  const [quizAnswered,setQuizAnswered]=useState(0);
  const [quizCorrect,setQuizCorrect]=useState(0);
  const [quizStreak,setQuizStreak]=useState(0);
  const [quizBestStreak,setQuizBestStreak]=useState(0);
  const [seconds,setSeconds]=useState(1500);
  const [running,setRunning]=useState(false);
  const [noteDraft,setNoteDraft]=useState('');
  const [noteSearch,setNoteSearch]=useState('');
  const [diaryFilter,setDiaryFilter]=useState<'Все'|'Короткие'|'Развёрнутые'>('Все');
  const [notes,setNotes]=useState<{id:string;text:string;date:string}[]>([]);
  const [subject,setSubject]=useState<'Математика'|'Английский'>('Математика');
  const [difficulty,setDifficulty]=useState('Лёгкий');
  const [sound,setSound]=useState(true);
  const [notifications,setNotifications]=useState(true);
  const [session,setSession]=useState(25);
  const [focusTask,setFocusTask]=useState('');
  const [focusSessions,setFocusSessions]=useState(0);
  const [focusMinutes,setFocusMinutes]=useState(0);
  const focusCompletionHandled=useRef(false);
  const [storageReady,setStorageReady]=useState(false);
  const [subjects,setSubjects]=useState<{id:string;name:string;topics:string[]}[]>([{id:'math',name:'Математика',topics:['Арифметика','Алгебра','Геометрия']},{id:'english',name:'Английский',topics:['Слова','Грамматика','Чтение']}]);
  const [selectedSubject,setSelectedSubject]=useState('math');
  const [completedTopics,setCompletedTopics]=useState<string[]>([]);
  const [topicSearch,setTopicSearch]=useState('');
  const [subjectDraft,setSubjectDraft]=useState('');
  const [topicDraft,setTopicDraft]=useState('');
  const [examDate,setExamDate]=useState('');
  const [xp,setXp]=useState(0);
  const [atmosphereChoice,setAtmosphereChoice]=useState('rain');
  const [updating,setUpdating]=useState(false);
  const [updateStatus,setUpdateStatus]=useState('Проверяй новые версии прямо здесь.');
  const done=tasks.filter(Boolean).length;
  const clock=useMemo(()=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'),[seconds]);
  useEffect(()=>{ if(!running)return; const id=setInterval(()=>setSeconds(s=>s>0?s-1:0),1000); return ()=>clearInterval(id); },[running]);
  useEffect(()=>{ if(running && seconds===0) setRunning(false); },[running,seconds]);
  useEffect(()=>{ quizFade.setValue(0); quizOffset.setValue(7); Animated.parallel([Animated.timing(quizFade,{toValue:1,duration:220,useNativeDriver:true}),Animated.timing(quizOffset,{toValue:0,duration:220,useNativeDriver:true})]).start(); },[questionIndex,subject,difficulty,quizFade,quizOffset]);
  useEffect(()=>{ screenFade.setValue(0); screenOffset.setValue(10); Animated.parallel([Animated.timing(screenFade,{toValue:1,duration:240,useNativeDriver:true}),Animated.spring(screenOffset,{toValue:0,speed:22,bounciness:3,useNativeDriver:true})]).start(); },[tab,screenFade,screenOffset]);
  useEffect(()=>{ if(!running){timerPulse.stopAnimation();timerPulse.setValue(1);return;} const pulse=Animated.loop(Animated.sequence([Animated.timing(timerPulse,{toValue:1.035,duration:1100,useNativeDriver:true}),Animated.timing(timerPulse,{toValue:1,duration:1100,useNativeDriver:true})])); pulse.start(); return ()=>pulse.stop(); },[running,timerPulse]);
  useEffect(()=>{ if(!running)return; activateKeepAwakeAsync('study-focus-timer').catch(()=>{}); return ()=>{ void deactivateKeepAwake('study-focus-timer').catch(()=>{}); }; },[running]);
  useEffect(()=>{ if(seconds===0)setRunning(false); },[seconds]);
  useEffect(()=>{ if(seconds===0&&running&&!focusCompletionHandled.current){focusCompletionHandled.current=true;setRunning(false);setFocusSessions(v=>v+1);setFocusMinutes(v=>v+session);setXp(v=>v+session);Alert.alert('Сессия завершена',`Отличная работа! Ты посвятил(а) фокусу ${session} минут и получил(а) ${session} XP.`);}},[seconds,running,session]);
  useEffect(()=>{ (async()=>{ try { const raw=await AsyncStorage.multiGet(['swl.tasks','swl.theme','swl.notes','swl.completedTopics','swl.sound','swl.notifications','swl.subjects','swl.examDate','swl.xp','swl.focusTask','swl.focusSessions','swl.focusMinutes']); const values=Object.fromEntries(raw); if(values['swl.tasks'])setTasks(JSON.parse(values['swl.tasks']!)); if(values['swl.theme']&&values['swl.theme'] in palettes)setTheme(values['swl.theme'] as ThemeName); if(values['swl.notes'])setNotes(JSON.parse(values['swl.notes']!)); if(values['swl.sound']!==null)setSound(values['swl.sound']==='true'); if(values['swl.notifications']!==null)setNotifications(values['swl.notifications']==='true'); if(values['swl.subjects'])setSubjects(JSON.parse(values['swl.subjects']!)); if(values['swl.completedTopics'])setCompletedTopics(JSON.parse(values['swl.completedTopics']!)); if(values['swl.examDate'])setExamDate(values['swl.examDate']!); if(values['swl.xp'])setXp(Number(values['swl.xp'])||0); if(values['swl.focusTask'])setFocusTask(values['swl.focusTask']!); if(values['swl.focusSessions'])setFocusSessions(Number(values['swl.focusSessions'])||0); if(values['swl.focusMinutes'])setFocusMinutes(Number(values['swl.focusMinutes'])||0); } catch(e) { console.warn('Не удалось загрузить сохранённые данные',e); } finally { setStorageReady(true); } })(); },[]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.tasks',JSON.stringify(tasks)).catch(()=>{}); },[tasks,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.theme',theme).catch(()=>{}); },[theme,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.notes',JSON.stringify(notes)).catch(()=>{}); },[notes,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.sound',String(sound)).catch(()=>{}); },[sound,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.notifications',String(notifications)).catch(()=>{}); },[notifications,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.subjects',JSON.stringify(subjects)).catch(()=>{}); },[subjects,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.completedTopics',JSON.stringify(completedTopics)).catch(()=>{}); },[completedTopics,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.examDate',examDate).catch(()=>{}); },[examDate,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.xp',String(xp)).catch(()=>{}); },[xp,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.focusTask',focusTask).catch(()=>{}); },[focusTask,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.focusSessions',String(focusSessions)).catch(()=>{}); },[focusSessions,storageReady]);
  useEffect(()=>{ if(storageReady)AsyncStorage.setItem('swl.focusMinutes',String(focusMinutes)).catch(()=>{}); },[focusMinutes,storageReady]);
  const saveNote=()=>{ const value=noteDraft.trim(); if(!value)return; setNotes(items=>[{id:String(Date.now()),text:value,date:new Date().toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})},...items]); setXp(v=>v+5); setNoteDraft(''); };
  const checkAndInstallUpdate=async()=>{
    if(updating)return;
    setUpdating(true);
    setUpdateStatus('Проверяем доступную версию…');
    try{
      const response=await fetch('https://api.github.com/repos/badalovnazim22-glitch/study-with-love-1/releases/latest',{headers:{Accept:'application/vnd.github+json'}});
      if(!response.ok)throw new Error(response.status===404?'Пока нет опубликованных обновлений.':'Не удалось проверить обновления. Попробуй позже.');
      const release=await response.json() as {tag_name?:string;assets?:{name:string;browser_download_url:string}[]};
      const latest=(release.tag_name||'').replace(/^v/,'');
      const installed=Constants.expoConfig?.version||'1.0.9';
      const parts=(value:string)=>value.split('.').map(part=>Number.parseInt(part,10)||0);
      const currentParts=parts(installed),latestParts=parts(latest);
      let newer=false;
      for(let i=0;i<Math.max(currentParts.length,latestParts.length);i++){
        if((latestParts[i]||0)>(currentParts[i]||0)){newer=true;break;}
        if((latestParts[i]||0)<(currentParts[i]||0))break;
      }
      if(!newer){
        setUpdateStatus('У тебя установлена последняя версия.');
        Alert.alert('Обновлений пока нет',`Установлена актуальная версия ${installed}.`);
        return;
      }
      const apk=release.assets?.find(asset=>asset.name.toLowerCase().endsWith('.apk'));
      if(!apk)throw new Error('В релизе не найден APK-файл.');
      setUpdateStatus('Скачиваем версию '+latest+'…');
      const target=(FileSystem.cacheDirectory||FileSystem.documentDirectory||'')+'study-with-love-update.apk';
      if(!target)throw new Error('Не удалось получить папку для загрузки.');
      const previous=await FileSystem.getInfoAsync(target);
      if(previous.exists)await FileSystem.deleteAsync(target,{idempotent:true});
      const download=await FileSystem.downloadAsync(apk.browser_download_url,target);
      if(download.status<200||download.status>=300)throw new Error('Не удалось скачать APK. Проверь подключение к интернету.');
      setUpdateStatus('Загрузка завершена. Открываем установщик Android…');
      const contentUri=await FileSystem.getContentUriAsync(download.uri);
      try{
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW',{data:contentUri,type:'application/vnd.android.package-archive',flags:1});
      }catch(installError){
        await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.MANAGE_UNKNOWN_APP_SOURCES,{data:'package:com.studywithlove.newapp'});
        Alert.alert('Разреши установку','Включи разрешение «Установка неизвестных приложений» для Study with Love. Затем вернись в приложение и снова нажми «Обновить приложение».');
      }
      setUpdateStatus('APK скачан. Подтверди установку в окне Android.');
    }catch(error){
      const message=error instanceof Error?error.message:'Неизвестная ошибка обновления.';
      setUpdateStatus(message);
      Alert.alert('Не удалось обновить приложение',message);
    }finally{
      setUpdating(false);
    }
  };

  const card=(extra:any={})=>[styles.card,{backgroundColor:c.card,borderColor:c.line},extra];
  const text=(extra:any={})=>[styles.text,{color:c.ink},extra];
  const muted=(extra:any={})=>[styles.muted,{color:c.muted},extra];
  const pill=(active:boolean)=>[styles.pill,{backgroundColor:active?c.accent:c.soft,borderColor:active?c.accent:c.line}];
  const label=(s:string)=><Text style={muted({fontSize:9,fontWeight:'800',letterSpacing:1.25})}>{s}</Text>;
  const title=(s:string,sub?:string)=><View style={{marginTop:9,marginBottom:24,paddingBottom:17,borderBottomWidth:1,borderBottomColor:c.line}}><Text style={{fontSize:9,fontWeight:'900',letterSpacing:2.2,color:c.accent,marginBottom:10}}>STUDY WITH LOVE  /  WORKSPACE</Text><Text style={text({fontSize:31,fontWeight:'900',letterSpacing:-1.4,lineHeight:35})}>{s}</Text>{!!sub&&<Text style={muted({fontSize:12,marginTop:8,lineHeight:18,maxWidth:310})}>{sub}</Text>}</View>;
  const button=(s:string,fn:()=>void,icon?:keyof typeof Ionicons.glyphMap)=><MotionTouchable onPress={fn} activeOpacity={.84} style={styles.primary}><LinearGradient colors={[c.accent,theme==='dark'?'#7059C6':'#A18AEF']} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.primaryGradient}>{!!icon&&<Ionicons name={icon} size={17} color="#fff"/>}<Text style={styles.primaryText}>{s}</Text></LinearGradient></MotionTouchable>;
  const tile=(icon:keyof typeof Ionicons.glyphMap,name:string,sub:string,fn:()=>void,color?:string)=><MotionTouchable onPress={fn} activeOpacity={.84} style={[styles.tile,{backgroundColor:c.card,borderColor:c.line}]}><View style={{flex:1,paddingRight:5}}><Text style={text({fontSize:13,fontWeight:'800'})}>{name}</Text><Text style={muted({fontSize:10,marginTop:5,lineHeight:14})}>{sub}</Text></View><View style={[styles.tileIcon,{backgroundColor:color||c.soft,width:43,height:43,borderRadius:15}]}><Ionicons name={icon} size={22} color={c.accent}/></View></MotionTouchable>;

  const home=()=>{
    const now=new Date();
    const today=now.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
    const week=Array.from({length:7},(_,i)=>{const d=new Date(now);const monday=(now.getDay()+6)%7;d.setDate(now.getDate()-monday+i);return {day:d.toLocaleDateString('ru-RU',{weekday:'short'}).replace('.',''),date:d.getDate(),active:d.toDateString()===now.toDateString()};});
    const next=done>=5?{title:'Сегодняшний план завершён',sub:'Ты уже сделал достаточно. Можно закрепить результат или отдохнуть.',icon:'checkmark-done-circle-outline' as const,tab:'achievements' as Tab,action:'Мои достижения'}:done===0?{title:'Начни с одного шага',sub:'Выбери тему и спокойно погрузись в неё.',icon:'book-outline' as const,tab:'lessons' as Tab,action:'Открыть учебный план'}:done<3?{title:'Продолжай в своём темпе',sub:'Каждый завершённый шаг приближает тебя к цели.',icon:'sparkles-outline' as const,tab:'quiz' as Tab,action:'Перейти к викторине'}:{title:'Закрепи то, что узнал',sub:'Запиши важную мысль или устрой короткую фокус-сессию.',icon:'timer-outline' as const,tab:'timer' as Tab,action:'Начать фокус'};
    const stats=[{value:String(xp),label:'ОПЫТ',icon:'flash-outline' as const},{value:String(notes.length),label:'ЗАПИСИ',icon:'journal-outline' as const},{value:String(focusSessions),label:'ФОКУС',icon:'timer-outline' as const}];
    return <>
      <View style={{paddingTop:8,flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:25}}>
        <View><Text style={{fontSize:9,fontWeight:'900',letterSpacing:2.1,color:c.accent}}>STUDY WITH LOVE</Text><Text style={muted({fontSize:10,marginTop:5,textTransform:'capitalize'})}>{today}</Text></View>
        <MotionTouchable onPress={()=>setTab('settings')} style={{width:42,height:42,borderRadius:16,backgroundColor:c.card,borderWidth:1,borderColor:c.line,alignItems:'center',justifyContent:'center'}}><Ionicons name="settings-outline" size={18} color={c.ink}/></MotionTouchable>
      </View>
      <View style={{marginBottom:20}}>
        <Text style={{fontSize:10,fontWeight:'900',letterSpacing:1.6,color:c.muted}}>ТВОЁ ПРОСТРАНСТВО ДЛЯ РОСТА</Text>
        <Text style={{fontSize:35,lineHeight:40,fontWeight:'900',letterSpacing:-1.8,color:c.ink,marginTop:9}}>Учись в своём{'\n'}ритме.</Text>
        <Text style={muted({fontSize:11,lineHeight:17,marginTop:8})}>Небольшие шаги сегодня — уверенность завтра.</Text>
      </View>
      <LinearGradient colors={theme==='dark'?['#39334E','#29243A']:['#8874C5','#65518F']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:18,borderRadius:27,marginBottom:20,overflow:'hidden'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View style={{paddingHorizontal:10,paddingVertical:7,borderRadius:13,backgroundColor:'rgba(255,255,255,.15)'}}><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1.2,color:'#FFFFFF'}}>ТВОЙ ДЕНЬ</Text></View>
          <Ionicons name="sparkles-outline" size={20} color="#F2EDFF"/>
        </View>
        <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginTop:20}}>
          <View><Text style={{fontSize:9,fontWeight:'800',letterSpacing:1.2,color:'#E9E2FA'}}>ВЫПОЛНЕНО</Text><Text style={{fontSize:52,lineHeight:58,fontWeight:'900',letterSpacing:-2.5,color:'#FFFFFF',marginTop:3}}>{done}<Text style={{fontSize:22,color:'#E9E2FA'}}> / 5</Text></Text></View>
          <View style={{width:66,height:66,borderRadius:23,backgroundColor:'rgba(255,255,255,.15)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.2)'}}><Text style={{fontSize:19,fontWeight:'900',color:'#FFFFFF'}}>{Math.round(Math.min(5,done)/5*100)}%</Text><Text style={{fontSize:7,fontWeight:'900',letterSpacing:.7,color:'#E9E2FA',marginTop:2}}>ПЛАНА</Text></View>
        </View>
        <View style={{height:7,borderRadius:8,backgroundColor:'rgba(255,255,255,.2)',overflow:'hidden',marginTop:16}}><View style={{height:7,width:(Math.min(100,done/5*100)+'%') as any,backgroundColor:'#FFFFFF',borderRadius:8}}/></View>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:10}}><Text style={{fontSize:9,fontWeight:'700',color:'#E9E2FA'}}>{done>=5?'Ты справился с планом!':'Осталось '+(5-done)+' небольших шагов'}</Text><Text style={{fontSize:9,fontWeight:'900',color:'#FFFFFF'}}>УРОВЕНЬ {Math.floor(xp/100)+1}</Text></View>
      </LinearGradient>
      <View style={{marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:11}}><Text style={{fontSize:16,fontWeight:'900',letterSpacing:-.4,color:c.ink}}>Неделя</Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:c.muted}}>ТВОЙ КАЛЕНДАРЬ</Text></View>
        <View style={{flexDirection:'row',gap:6}}>{week.map((d,i)=><View key={i} style={{flex:1,minHeight:72,borderRadius:17,backgroundColor:d.active?c.soft:c.card,borderWidth:1,borderColor:d.active?c.accent:c.line,alignItems:'center',justifyContent:'center',gap:8}}><Text style={{fontSize:8,fontWeight:'800',textTransform:'uppercase',color:d.active?c.accent:c.muted}}>{d.day}</Text><Text style={{fontSize:13,fontWeight:'900',color:d.active?c.accent:c.ink}}>{d.date}</Text><View style={{width:5,height:5,borderRadius:3,backgroundColor:d.active?c.accent:'transparent'}}/></View>)}</View>
      </View>
      <View style={{marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}><Text style={{fontSize:16,fontWeight:'900',letterSpacing:-.4,color:c.ink}}>Твоя статистика</Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:c.muted}}>НАКОПЛЕНО</Text></View>
        <View style={{flexDirection:'row',gap:8}}>{stats.map(item=><View key={item.label} style={{flex:1,minHeight:91,borderRadius:19,backgroundColor:c.card,borderWidth:1,borderColor:c.line,padding:12,justifyContent:'space-between'}}><View style={{width:29,height:29,borderRadius:11,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name={item.icon} size={15} color={c.accent}/></View><View><Text style={{fontSize:21,fontWeight:'900',letterSpacing:-.8,color:c.ink}}>{item.value}</Text><Text style={{fontSize:7,fontWeight:'900',letterSpacing:1,color:c.muted,marginTop:3}}>{item.label}</Text></View></View>)}</View>
      </View>
      <View style={{borderRadius:24,backgroundColor:c.card,borderWidth:1,borderColor:c.line,padding:16,marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:11}}><View style={{width:30,height:30,borderRadius:11,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name="compass-outline" size={16} color={c.accent}/></View><Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:c.accent}}>СЛЕДУЮЩИЙ ШАГ</Text></View>
        <Text style={{fontSize:18,fontWeight:'900',letterSpacing:-.5,color:c.ink}}>{next.title}</Text>
        <Text style={muted({fontSize:10,lineHeight:16,marginTop:6})}>{next.sub}</Text>
        <MotionTouchable onPress={()=>setTab(next.tab)} style={{marginTop:15,minHeight:47,borderRadius:17,backgroundColor:c.accent,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9}}><Text style={{fontSize:10,fontWeight:'900',color:'#FFFFFF'}}>{next.action}</Text><Ionicons name="arrow-forward" size={15} color="#FFFFFF"/></MotionTouchable>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:9}}><Text style={{fontSize:16,fontWeight:'900',letterSpacing:-.4,color:c.ink}}>Продолжить</Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:c.muted}}>БЫСТРЫЙ ДОСТУП</Text></View>
      {[{name:'Учебный план',detail:'Предметы и темы',icon:'library-outline' as const,tab:'lessons' as Tab},{name:'Викторина',detail:'Проверь знания',icon:'help-circle-outline' as const,tab:'quiz' as Tab},{name:'Дневник',detail:'Мысли и заметки',icon:'book-outline' as const,tab:'diary' as Tab},{name:'Фокус-таймер',detail:'Время для задачи',icon:'timer-outline' as const,tab:'timer' as Tab}].map(item=><MotionTouchable key={item.tab} onPress={()=>setTab(item.tab)} style={{minHeight:62,flexDirection:'row',alignItems:'center',backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:17,paddingHorizontal:13,marginBottom:7,gap:12}}><View style={{width:35,height:35,borderRadius:13,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name={item.icon} size={17} color={c.accent}/></View><View style={{flex:1}}><Text style={{fontSize:11,fontWeight:'900',color:c.ink}}>{item.name}</Text><Text style={muted({fontSize:9,marginTop:3})}>{item.detail}</Text></View><Ionicons name="chevron-forward" size={15} color={c.muted}/></MotionTouchable>)}
    </>;
  };

  const lessons=()=>{
    const active=subjects.find(item=>item.id===selectedSubject)||subjects[0];
    const totalTopics=subjects.reduce((sum,item)=>sum+item.topics.length,0);
    const topicKey=(topic:string)=>active?active.id+':'+topic:'';
    const isComplete=(topic:string)=>completedTopics.includes(topicKey(topic));
    const completedCount=active?active.topics.filter(isComplete).length:0;
    const progress=active&&active.topics.length?Math.round(completedCount/active.topics.length*100):0;
    const filteredTopics=active?active.topics.map((topic,index)=>({topic,index})).filter(item=>item.topic.toLowerCase().includes(topicSearch.trim().toLowerCase())):[];
    const addSubject=()=>{const name=subjectDraft.trim();if(!name)return;const id=String(Date.now());setSubjects(items=>[...items,{id,name,topics:[]}]);setSelectedSubject(id);setSubjectDraft('');setTopicSearch('');};
    const addTopic=()=>{const name=topicDraft.trim();if(!name||!active||active.topics.some(t=>t.toLowerCase()===name.toLowerCase()))return;setSubjects(items=>items.map(item=>item.id===active.id?{...item,topics:[...item.topics,name]}:item));setTopicDraft('');};
    const toggleTopic=(topic:string)=>{const key=topicKey(topic);const isDone=completedTopics.includes(key);setCompletedTopics(items=>isDone?items.filter(x=>x!==key):[...items,key]);if(!isDone)setXp(v=>v+2);};
    const removeSubject=()=>{if(!active||active.id==='math'||active.id==='english')return;Alert.alert('Удалить предмет?',`«${active.name}» и его список тем будут удалены.`,[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>{setSubjects(items=>items.filter(x=>x.id!==active.id));setCompletedTopics(items=>items.filter(x=>!x.startsWith(active.id+':')));setSelectedSubject(subjects.find(x=>x.id!==active.id)?.id||'math');}}]);};
    return <>
      <View style={{paddingTop:8,marginBottom:20}}>
        <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2,color:c.accent}}>ТВОЯ УЧЕБНАЯ СИСТЕМА</Text>
        <Text style={{fontSize:34,lineHeight:39,fontWeight:'900',letterSpacing:-1.5,color:c.ink,marginTop:9}}>Учёба, которую{ '\\n' }ты контролируешь.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:8})}>Собери личную программу и двигайся вперёд небольшими шагами.</Text>
      </View>
      <View style={{flexDirection:'row',gap:10,marginBottom:20}}>
        <View style={{flex:1,backgroundColor:c.card,borderRadius:21,padding:15,borderWidth:1,borderColor:c.line}}>
          <View style={{width:32,height:32,borderRadius:12,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name="library-outline" size={17} color={c.accent}/></View>
          <Text style={{fontSize:26,fontWeight:'900',color:c.ink,marginTop:10}}>{subjects.length}</Text><Text style={{fontSize:9,fontWeight:'800',letterSpacing:.8,color:c.muted,marginTop:2}}>ПРЕДМЕТОВ</Text>
        </View>
        <View style={{flex:1,backgroundColor:c.card,borderRadius:21,padding:15,borderWidth:1,borderColor:c.line}}>
          <View style={{width:32,height:32,borderRadius:12,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name="checkmark-done-circle-outline" size={17} color={c.accent}/></View>
          <Text style={{fontSize:26,fontWeight:'900',color:c.ink,marginTop:10}}>{completedTopics.length}<Text style={{fontSize:13,color:c.muted}}> / {totalTopics}</Text></Text><Text style={{fontSize:9,fontWeight:'800',letterSpacing:.8,color:c.muted,marginTop:2}}>ТЕМ ЗАВЕРШЕНО</Text>
        </View>
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:11}}>
        <Text style={{fontSize:18,fontWeight:'900',color:c.ink}}>Мои предметы</Text><Text style={{fontSize:9,fontWeight:'800',letterSpacing:1,color:c.muted}}>ВЫБЕРИ ОДИН</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingBottom:17}}>
        {subjects.map((item,index)=>{const count=item.topics.filter(t=>completedTopics.includes(item.id+':'+t)).length;const selected=selectedSubject===item.id;return <MotionTouchable key={item.id} onPress={()=>{setSelectedSubject(item.id);setTopicDraft('');setTopicSearch('');}} style={{width:151,minHeight:116,padding:14,borderRadius:23,backgroundColor:selected?c.accent:c.card,borderWidth:1,borderColor:selected?c.accent:c.line,justifyContent:'space-between'}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><View style={{width:31,height:31,borderRadius:12,backgroundColor:selected?'rgba(255,255,255,.19)':c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name={item.id==='math'?'calculator-outline':item.id==='english'?'language-outline':'bookmark-outline'} size={16} color={selected?'#FFFFFF':c.accent}/></View><Text style={{fontSize:9,fontWeight:'900',color:selected?'#EEE8FA':c.muted}}>0{index+1}</Text></View>
          <View><Text numberOfLines={1} style={{fontSize:13,fontWeight:'900',color:selected?'#FFFFFF':c.ink}}>{item.name}</Text><Text style={{fontSize:10,color:selected?'#EEE8FA':c.muted,marginTop:4}}>{count} / {item.topics.length} тем изучено</Text></View>
        </MotionTouchable>;})}
      </ScrollView>
      <View style={{backgroundColor:c.card,borderRadius:22,borderWidth:1,borderColor:c.line,padding:15,marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:9}}><Ionicons name="add-circle-outline" size={18} color={c.accent}/><Text style={{fontSize:13,fontWeight:'900',color:c.ink}}>Добавить предмет</Text></View>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <TextInput value={subjectDraft} onChangeText={setSubjectDraft} placeholder="Название предмета" placeholderTextColor={c.muted} onSubmitEditing={addSubject} style={{flex:1,height:43,borderRadius:14,backgroundColor:c.bg,paddingHorizontal:12,color:c.ink,fontSize:11}}/>
          <MotionTouchable disabled={!subjectDraft.trim()} onPress={addSubject} style={{height:43,paddingHorizontal:15,borderRadius:14,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',opacity:subjectDraft.trim()?1:.4}}><Text style={{fontSize:10,fontWeight:'900',color:'#FFFFFF'}}>Создать</Text></MotionTouchable>
        </View>
      </View>
      {active&&<>
        <View style={{backgroundColor:c.soft,borderRadius:25,padding:17,marginBottom:18}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <View style={{flex:1,paddingRight:10}}><Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.3,color:c.muted}}>ТЕКУЩИЙ ПРЕДМЕТ</Text><Text style={{fontSize:23,fontWeight:'900',letterSpacing:-.6,color:c.ink,marginTop:5}}>{active.name}</Text></View>
            <View style={{width:66,height:66,borderRadius:23,backgroundColor:c.card,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:22,fontWeight:'900',color:c.accent}}>{progress}%</Text></View>
          </View>
          <View style={{height:8,backgroundColor:c.card,borderRadius:10,overflow:'hidden',marginTop:16}}><View style={{height:8,width:(progress+'%') as `${number}%`,backgroundColor:c.accent,borderRadius:10}}/></View>
          <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:9}}><Text style={{fontSize:10,color:c.muted}}>{completedCount} тем пройдено</Text><Text style={{fontSize:10,color:c.muted}}>Осталось {active.topics.length-completedCount}</Text></View>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
          <Text style={{fontSize:18,fontWeight:'900',color:c.ink}}>План изучения</Text><Text style={{fontSize:10,color:c.muted}}>{filteredTopics.length} тем</Text>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:16,paddingHorizontal:12,marginBottom:10}}>
          <Ionicons name="search-outline" size={17} color={c.muted}/><TextInput value={topicSearch} onChangeText={setTopicSearch} placeholder="Поиск по темам..." placeholderTextColor={c.muted} style={{flex:1,height:44,paddingHorizontal:9,color:c.ink,fontSize:11}}/>{!!topicSearch&&<MotionTouchable onPress={()=>setTopicSearch('')}><Ionicons name="close-circle" size={17} color={c.muted}/></MotionTouchable>}
        </View>
        {filteredTopics.length?filteredTopics.map(({topic,index})=>{const isDone=isComplete(topic);return <MotionTouchable key={active.id+'-'+index} onPress={()=>toggleTopic(topic)} style={{minHeight:70,flexDirection:'row',alignItems:'center',gap:12,backgroundColor:c.card,borderRadius:18,borderWidth:1,borderColor:isDone?c.accent:c.line,paddingHorizontal:13,paddingVertical:11,marginBottom:8}}>
          <View style={{width:34,height:34,borderRadius:13,backgroundColor:isDone?c.soft:c.bg,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>{String(index+1).padStart(2,'0')}</Text></View>
          <View style={{flex:1}}><Text style={{fontSize:12,fontWeight:'800',color:isDone?c.muted:c.ink,textDecorationLine:isDone?'line-through':'none'}}>{topic}</Text><Text style={{fontSize:9,color:c.muted,marginTop:4}}>{isDone?'Завершено · получено 2 XP':'Нажми, когда изучишь тему'}</Text></View>
          <View style={{width:27,height:27,borderRadius:14,borderWidth:1.5,borderColor:isDone?c.accent:c.line,backgroundColor:isDone?c.accent:'transparent',alignItems:'center',justifyContent:'center'}}>{isDone&&<Ionicons name="checkmark" size={15} color="#FFFFFF"/>}</View>
        </MotionTouchable>; }):<View style={{backgroundColor:c.card,borderRadius:19,borderWidth:1,borderColor:c.line,padding:23,alignItems:'center',marginBottom:10}}><Ionicons name="documents-outline" size={25} color={c.muted}/><Text style={{fontSize:12,fontWeight:'900',color:c.ink,marginTop:8}}>{topicSearch?'Ничего не найдено':'Пока нет тем'}</Text><Text style={{fontSize:10,color:c.muted,marginTop:5,textAlign:'center'}}>Добавь первую тему в форму ниже.</Text></View>}
        <View style={{backgroundColor:c.card,borderRadius:22,borderWidth:1,borderColor:c.line,padding:15,marginTop:8}}>
          <Text style={{fontSize:14,fontWeight:'900',color:c.ink,marginBottom:10}}>Новая тема</Text>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <TextInput value={topicDraft} onChangeText={setTopicDraft} placeholder="Например, основные понятия" placeholderTextColor={c.muted} onSubmitEditing={addTopic} style={{flex:1,height:44,borderRadius:14,backgroundColor:c.bg,paddingHorizontal:12,color:c.ink,fontSize:11}}/>
            <MotionTouchable onPress={addTopic} disabled={!topicDraft.trim()} style={{width:44,height:44,borderRadius:15,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',opacity:topicDraft.trim()?1:.4}}><Ionicons name="add" size={22} color="#FFFFFF"/></MotionTouchable>
          </View>
          {!['math','english'].includes(active.id)&&<MotionTouchable onPress={removeSubject} style={{alignSelf:'flex-start',paddingTop:14}}><Text style={{fontSize:10,fontWeight:'800',color:'#B45C68'}}>Удалить этот предмет</Text></MotionTouchable>}
        </View>
      </>}
    </>;
  };

  const quiz=()=>{
    const questions=quizBank[`${subject}-${difficulty}`]||quizBank['Математика-Лёгкий'];
    const currentQuestion=questions[questionIndex];
    const correct=answer===currentQuestion?.correct;
    const resetRound=()=>{setQuestionIndex(0);setAnswer(null);setQuizScore(0);setQuizAnswered(0);setQuizCorrect(0);setQuizStreak(0);};
    const nextQuestion=()=>{setAnswer(null);setQuestionIndex(index=>index+1);};
    const changeSubject=(item:'Математика'|'Английский')=>{setSubject(item);resetRound();};
    const changeDifficulty=(item:string)=>{setDifficulty(item);resetRound();};
    if(questionIndex>=questions.length)return <>
      <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2,color:c.accent,marginTop:12}}>02  /  РЕЗУЛЬТАТ</Text>
      <Text style={{fontSize:37,lineHeight:42,fontWeight:'900',letterSpacing:-1.8,color:c.ink,marginTop:13}}>Раунд пройден.</Text>
      <View style={{paddingVertical:26,borderTopWidth:1,borderBottomWidth:1,borderColor:c.line,marginTop:23,marginBottom:23}}>
        <Text style={{fontSize:67,lineHeight:74,fontWeight:'900',letterSpacing:-3,color:c.accent}}>{quizCorrect}<Text style={{fontSize:22,color:c.muted}}> / {questions.length}</Text></Text>
        <Text style={muted({fontSize:12,marginTop:5})}>правильных ответов</Text>
        <View style={{height:6,backgroundColor:c.line,borderRadius:5,overflow:'hidden',marginTop:18}}><View style={{height:6,width:(quizCorrect/questions.length*100+'%') as `${number}%`,backgroundColor:c.accent}}/></View>
        <View style={{flexDirection:'row',gap:28,marginTop:22}}><View><Text style={{fontSize:23,fontWeight:'900',color:c.ink}}>{quizScore}</Text><Text style={{fontSize:9,fontWeight:'900',letterSpacing:1,color:c.muted,marginTop:3}}>XP ПОЛУЧЕНО</Text></View><View><Text style={{fontSize:23,fontWeight:'900',color:c.ink}}>{quizBestStreak}</Text><Text style={{fontSize:9,fontWeight:'900',letterSpacing:1,color:c.muted,marginTop:3}}>ЛУЧШАЯ СЕРИЯ</Text></View></View>
      </View>
      <Text style={text({fontSize:17,fontWeight:'900'})}>{quizCorrect===questions.length?'Без ошибок — прекрасная работа.':quizCorrect>=questions.length/2?'Хороший результат. Закрепи то, что вызвало вопросы.':'Повтори материал и попробуй ещё раз.'}</Text>
      <Text style={muted({fontSize:11,marginTop:6})}>{subject} · {difficulty.toLowerCase()} уровень</Text>
      <MotionTouchable onPress={resetRound} style={{marginTop:24,minHeight:51,borderRadius:26,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}><Ionicons name="refresh-outline" size={17} color="#FFFFFF"/><Text style={{fontSize:12,fontWeight:'900',color:'#FFFFFF'}}>Начать новый раунд</Text></MotionTouchable>
    </>;
    return <>
      <View style={{paddingTop:12,marginBottom:25}}>
        <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2.3,color:c.accent}}>02  /  ПРАКТИКА</Text>
        <Text style={{fontSize:37,lineHeight:42,fontWeight:'900',letterSpacing:-1.8,color:c.ink,marginTop:13}}>Думай. Решай.{ '\n' }Проверяй себя.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:10})}>Небольшая тренировка помогает лучше запомнить материал.</Text>
      </View>
      <View style={{flexDirection:'row',gap:18,marginBottom:19}}>
        {(['Математика','Английский'] as const).map(item=><MotionTouchable key={item} onPress={()=>changeSubject(item)} style={{paddingBottom:9,borderBottomWidth:2,borderColor:subject===item?c.accent:'transparent'}}><Text style={{fontSize:12,fontWeight:'900',color:subject===item?c.accent:c.muted}}>{item}</Text></MotionTouchable>)}
      </View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:12,borderTopWidth:1,borderBottomWidth:1,borderColor:c.line,marginBottom:22}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:c.muted}}>УРОВЕНЬ СЛОЖНОСТИ</Text>
        <View style={{flexDirection:'row',gap:5}}>{['Лёгкий','Средний','Сложный'].map(item=><MotionTouchable key={item} onPress={()=>changeDifficulty(item)} style={{paddingHorizontal:10,paddingVertical:8,borderRadius:15,backgroundColor:difficulty===item?c.accent:c.soft}}><Text style={{fontSize:9,fontWeight:'900',color:difficulty===item?'#FFFFFF':c.muted}}>{item}</Text></MotionTouchable>)}</View>
      </View>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end',marginBottom:12}}>
        <View><Text style={{fontSize:10,fontWeight:'900',letterSpacing:1.3,color:c.muted}}>ВОПРОС {String(questionIndex+1).padStart(2,'0')}</Text><Text style={{fontSize:25,fontWeight:'900',color:c.ink,marginTop:4}}>{subject}</Text></View>
        <View style={{alignItems:'flex-end'}}><Text style={{fontSize:21,fontWeight:'900',color:c.accent}}>{quizScore} XP</Text><Text style={muted({fontSize:9,marginTop:2})}>{quizStreak} подряд</Text></View>
      </View>
      <View style={{height:5,backgroundColor:c.line,borderRadius:5,overflow:'hidden',marginBottom:23}}><View style={{height:5,width:((questionIndex+1)/questions.length*100+'%') as `${number}%`,backgroundColor:c.accent}}/></View>
      <Animated.View style={{opacity:quizFade,transform:[{translateY:quizOffset}]}}>
        <Text style={{fontSize:23,lineHeight:31,fontWeight:'900',letterSpacing:-.6,color:c.ink,marginBottom:20}}>{currentQuestion.q}</Text>
        <View style={{borderTopWidth:1,borderColor:c.line}}>
          {currentQuestion.options.map((option,i)=>{const isCorrect=i===currentQuestion.correct,selected=answer===i;const bg=answer!==null&&isCorrect?'#E4F0E7':answer!==null&&selected?'#F6E8E9':'transparent';const color=answer!==null&&isCorrect?'#286744':answer!==null&&selected?'#A13F50':c.ink;return <MotionTouchable key={option} disabled={answer!==null} onPress={()=>{setAnswer(i);setQuizAnswered(v=>v+1);if(isCorrect){setQuizScore(v=>v+10);setQuizCorrect(v=>v+1);setQuizBestStreak(best=>Math.max(best,quizStreak+1));setQuizStreak(v=>v+1);setXp(v=>v+10);}else setQuizStreak(0);} } style={{minHeight:61,paddingHorizontal:12,flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:1,borderColor:c.line,backgroundColor:bg}}>
            <Text style={{fontSize:11,fontWeight:'900',color:answer!==null&&isCorrect?'#286744':c.muted,width:23}}>{String.fromCharCode(65+i)}</Text><Text style={{fontSize:13,fontWeight:'700',color,flex:1}}>{option}</Text>{answer!==null&&isCorrect&&<Ionicons name="checkmark-circle" size={19} color="#32845A"/>}{answer!==null&&selected&&!isCorrect&&<Ionicons name="close-circle" size={19} color="#B65364"/>}
          </MotionTouchable>;})}
        </View>
        {answer!==null&&<View style={{paddingVertical:13,borderBottomWidth:1,borderColor:c.line}}><Text style={{fontSize:12,fontWeight:'900',color:correct?'#32845A':'#A54C5B'}}>{correct?'Верно! +10 XP':'Правильный ответ отмечен выше'}</Text><Text style={muted({fontSize:11,lineHeight:17,marginTop:5})}>{currentQuestion.hint}</Text></View>}
      </Animated.View>
      {answer!==null&&<MotionTouchable onPress={nextQuestion} style={{marginTop:19,minHeight:50,borderRadius:25,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}><Text style={{fontSize:12,fontWeight:'900',color:'#FFFFFF'}}>{questionIndex===questions.length-1?'Завершить раунд':'Следующий вопрос'}</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF"/></MotionTouchable>}
    </>;
  };

  const diary=()=>{
    const searched=notes.filter(n=>n.text.toLowerCase().includes(noteSearch.trim().toLowerCase()));
    const visibleNotes=searched.filter(n=>diaryFilter==='Все'||(diaryFilter==='Короткие'?n.text.trim().length<180:n.text.trim().length>=180));
    const totalWords=notes.reduce((sum,n)=>sum+n.text.trim().split(/\s+/).filter(Boolean).length,0);
    const wordCount=noteDraft.trim()?noteDraft.trim().split(/\s+/).filter(Boolean).length:0;
    const prompts=['Что сегодня получилось?','Какая мысль запомнилась?','Что хочу попробовать завтра?'];
    const removeNote=(id:string)=>Alert.alert('Удалить запись?','Эта запись будет удалена из дневника.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>setNotes(items=>items.filter(x=>x.id!==id))}]);
    const filters:('Все'|'Короткие'|'Развёрнутые')[]=['Все','Короткие','Развёрнутые'];
    return <>
      <View style={{paddingTop:12,marginBottom:27}}>
        <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2.3,color:c.accent}}>04  /  ЛИЧНЫЕ ЗАМЕТКИ</Text>
        <Text style={{fontSize:38,lineHeight:43,fontWeight:'900',letterSpacing:-2,color:c.ink,marginTop:13}}>Оставь здесь{ '\n' }свои мысли.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:10})}>Небольшое место для идей, наблюдений и важных моментов.</Text>
      </View>
      <View style={{flexDirection:'row',gap:0,borderTopWidth:1,borderBottomWidth:1,borderColor:c.line,paddingVertical:14,marginBottom:24}}>
        {[{v:String(notes.length),t:'ЗАПИСЕЙ'},{v:String(totalWords),t:'СЛОВ'},{v:String(notes.length?Math.max(...notes.map(n=>n.text.length)):0),t:'МАКС. ДЛИНА'}].map((x,i)=><View key={x.t} style={{flex:1,borderLeftWidth:i?1:0,borderColor:c.line,paddingLeft:i?12:0}}><Text style={{fontSize:23,fontWeight:'900',color:c.ink}}>{x.v}</Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:.9,color:c.muted,marginTop:4}}>{x.t}</Text></View>)}
      </View>
      <Text style={{fontSize:10,fontWeight:'900',letterSpacing:1.4,color:c.muted,marginBottom:10}}>МОЖЕШЬ НАЧАТЬ С ЭТОГО</Text>
      <View style={{marginBottom:24}}>{prompts.map((prompt,i)=><MotionTouchable key={prompt} onPress={()=>setNoteDraft(v=>v.trim()?v+'\n\n'+prompt+'\n':prompt+'\n')} style={{minHeight:43,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderColor:c.line,gap:10}}><Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>0{i+1}</Text><Text style={{fontSize:12,fontWeight:'700',color:c.ink,flex:1}}>{prompt}</Text><Ionicons name="arrow-forward-outline" size={15} color={c.muted}/></MotionTouchable>)}</View>
      <Text style={{fontSize:18,fontWeight:'900',color:c.ink,marginBottom:5}}>Новая запись</Text>
      <Text style={muted({fontSize:10,marginBottom:9})}>Пиши свободно — можно вернуться к этому позже.</Text>
      <TextInput value={noteDraft} onChangeText={setNoteDraft} multiline maxLength={1200} placeholder="О чём ты думаешь сейчас?" placeholderTextColor={c.muted} textAlignVertical="top" style={{minHeight:145,padding:14,borderRadius:18,backgroundColor:c.card,borderWidth:1,borderColor:c.line,color:c.ink,fontSize:13,lineHeight:21}}/>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:8,marginBottom:12}}><Text style={muted({fontSize:9})}>{wordCount} слов</Text><Text style={muted({fontSize:9})}>{noteDraft.length}/1200</Text></View>
      <MotionTouchable disabled={!noteDraft.trim()} onPress={saveNote} style={{minHeight:48,borderRadius:24,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,opacity:noteDraft.trim()?1:.4,marginBottom:27}}><Ionicons name="bookmark-outline" size={16} color="#FFFFFF"/><Text style={{fontSize:11,fontWeight:'900',color:'#FFFFFF'}}>Сохранить в дневник</Text></MotionTouchable>
      <View style={{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',marginBottom:12}}><Text style={{fontSize:20,fontWeight:'900',color:c.ink}}>Архив записей</Text><Text style={muted({fontSize:10})}>{visibleNotes.length} / {notes.length}</Text></View>
      <View style={{flexDirection:'row',gap:7,marginBottom:12}}>{filters.map(filter=><MotionTouchable key={filter} onPress={()=>setDiaryFilter(filter)} style={{paddingHorizontal:12,paddingVertical:8,borderRadius:16,backgroundColor:diaryFilter===filter?c.accent:c.soft}}><Text style={{fontSize:9,fontWeight:'900',color:diaryFilter===filter?'#FFFFFF':c.muted}}>{filter}</Text></MotionTouchable>)}</View>
      <View style={{flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderColor:c.line,marginBottom:8}}><Ionicons name="search-outline" size={16} color={c.muted}/><TextInput value={noteSearch} onChangeText={setNoteSearch} placeholder="Поиск по записям..." placeholderTextColor={c.muted} style={{flex:1,padding:10,color:c.ink,fontSize:11}}/></View>
      {visibleNotes.length===0?<View style={{paddingVertical:28,alignItems:'center'}}><Ionicons name="journal-outline" size={27} color={c.muted}/><Text style={text({fontSize:12,fontWeight:'800',marginTop:9})}>{notes.length?'Ничего не найдено':'Здесь пока тихо'}</Text><Text style={muted({fontSize:10,marginTop:4})}>Сохранённые записи появятся здесь.</Text></View>:visibleNotes.map((n,i)=><View key={n.id} style={{paddingVertical:15,borderBottomWidth:1,borderColor:c.line}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8}}><Text style={{fontSize:9,fontWeight:'900',letterSpacing:.7,color:c.accent}}>{String(visibleNotes.length-i).padStart(2,'0')}  ·  {n.date}</Text><MotionTouchable onPress={()=>removeNote(n.id)} style={{padding:5}}><Ionicons name="trash-outline" size={15} color={c.muted}/></MotionTouchable></View>
        <Text style={{fontSize:12,lineHeight:19,color:c.ink}}>{n.text}</Text>
      </View>)}
    </>;
  };

  const timer=()=>{
    const elapsed=Math.max(0,session*60-seconds);
    const progress=Math.min(100,Math.round(elapsed/(session*60)*100));
    const presets=[15,25,45,60];
    const completed=seconds===0;
    const timerSurface=theme==='dark'?'#25222D':c.card;
    const timerTrack=theme==='dark'?'#49415D':c.soft;
    return <>
      <View style={{paddingTop:10,marginBottom:22}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:12}}>
          <View style={{width:7,height:7,borderRadius:4,backgroundColor:c.accent}}/>
          <Text style={{fontSize:9,fontWeight:'900',letterSpacing:2.2,color:c.accent}}>FOCUS STUDIO  /  05</Text>
        </View>
        <Text style={{fontSize:36,lineHeight:41,fontWeight:'900',letterSpacing:-1.8,color:c.ink}}>Время для{'\n'}главного.</Text>
        <Text style={muted({fontSize:11,lineHeight:18,marginTop:9})}>Одна задача. Один спокойный ритм. Остальное подождёт.</Text>
      </View>

      <View style={{borderRadius:30,backgroundColor:timerSurface,borderWidth:1,borderColor:c.line,padding:19,marginBottom:19,overflow:'hidden'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:18}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <View style={{width:34,height:34,borderRadius:13,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}>
              <Ionicons name="hourglass-outline" size={17} color={c.accent}/>
            </View>
            <View>
              <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:c.ink}}>ФОКУС-СЕССИЯ</Text>
              <Text style={{fontSize:8,fontWeight:'700',color:c.muted,marginTop:3}}>{session} минут · личный ритм</Text>
            </View>
          </View>
          <View style={{paddingHorizontal:10,paddingVertical:7,borderRadius:14,backgroundColor:c.soft,flexDirection:'row',alignItems:'center',gap:6}}>
            <View style={{width:6,height:6,borderRadius:3,backgroundColor:completed?'#58A889':running?c.accent:c.muted}}/>
            <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.6,color:c.accent}}>{completed?'ГОТОВО':running?'В ПРОЦЕССЕ':'ОЖИДАНИЕ'}</Text>
          </View>
        </View>

        <View style={{alignItems:'center',paddingTop:6,paddingBottom:18}}>
          <Animated.View style={{width:224,height:224,borderRadius:112,borderWidth:9,borderColor:timerTrack,alignItems:'center',justifyContent:'center',transform:[{scale:timerPulse}]}}>
            <View style={{width:202,height:202,borderRadius:101,backgroundColor:c.bg,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:c.line}}>
              <Text style={{fontSize:8,fontWeight:'900',letterSpacing:1.7,color:c.muted,marginBottom:9}}>ОСТАЛОСЬ</Text>
              <Text style={{fontSize:57,lineHeight:64,fontWeight:'900',letterSpacing:-3.5,fontVariant:['tabular-nums'],color:c.ink}}>{clock}</Text>
              <Text style={{fontSize:8,fontWeight:'900',letterSpacing:1.4,color:c.accent,marginTop:8}}>{completed?'ЦЕЛЬ ДОСТИГНУТА':running?'СОСРЕДОТОЧЬСЯ':'ТВОЁ ВРЕМЯ'}</Text>
            </View>
          </Animated.View>
          <View style={{width:'100%',marginTop:19}}>
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
              <Text style={{fontSize:8,fontWeight:'900',letterSpacing:1.2,color:c.muted}}>ПРОГРЕСС</Text>
              <Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>{progress}%</Text>
            </View>
            <AnimatedProgress progress={progress} color={c.accent} trackColor={timerTrack} style={{height:8}}/>
          </View>
        </View>

        {completed&&<View style={{padding:12,borderRadius:16,backgroundColor:c.soft,flexDirection:'row',alignItems:'center',gap:9,marginBottom:14}}>
          <Ionicons name="checkmark-circle" size={19} color={c.accent}/>
          <Text style={{fontSize:10,fontWeight:'800',color:c.ink,flex:1,lineHeight:15}}>Сессия завершена. Отличная работа — теперь можно отдохнуть.</Text>
        </View>}

        <View style={{flexDirection:'row',gap:9}}>
          <MotionTouchable onPress={()=>{if(running){setRunning(false);return;}if(completed)setSeconds(session*60);focusCompletionHandled.current=false;setRunning(true);}} style={{flex:1,minHeight:52,borderRadius:19,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}>
            <Ionicons name={running?'pause':'play'} size={16} color="#FFFFFF"/>
            <Text style={{fontSize:11,fontWeight:'900',color:'#FFFFFF'}}>{running?'Пауза':completed?'Начать заново':'Начать фокус'}</Text>
          </MotionTouchable>
          <MotionTouchable onPress={()=>{setRunning(false);setSeconds(session*60);focusCompletionHandled.current=false;}} style={{width:52,minHeight:52,borderRadius:19,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="refresh-outline" size={19} color={c.accent}/>
          </MotionTouchable>
        </View>
      </View>

      <View style={{borderRadius:24,backgroundColor:timerSurface,borderWidth:1,borderColor:c.line,padding:16,marginBottom:19}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:9,marginBottom:11}}>
          <View style={{width:31,height:31,borderRadius:11,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="bookmark-outline" size={15} color={c.accent}/>
          </View>
          <View style={{flex:1}}>
            <Text style={{fontSize:11,fontWeight:'900',color:c.ink}}>Задача на эту сессию</Text>
            <Text style={{fontSize:8,color:c.muted,marginTop:2}}>Запиши, чему уделишь внимание</Text>
          </View>
        </View>
        <TextInput value={focusTask} onChangeText={setFocusTask} placeholder="Например, повторить одну тему" placeholderTextColor={c.muted} maxLength={70} style={{minHeight:48,paddingHorizontal:14,borderRadius:16,backgroundColor:c.bg,borderWidth:1,borderColor:c.line,color:c.ink,fontSize:11}}/>
      </View>

      <View style={{marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',marginBottom:11}}>
          <Text style={{fontSize:17,fontWeight:'900',letterSpacing:-.5,color:c.ink}}>Длительность</Text>
          <Text style={{fontSize:8,fontWeight:'900',letterSpacing:1.2,color:c.muted}}>ВЫБЕРИ РИТМ</Text>
        </View>
        <View style={{flexDirection:'row',gap:8}}>
          {presets.map(n=><MotionTouchable key={n} onPress={()=>{setSession(n);setSeconds(n*60);setRunning(false);focusCompletionHandled.current=false;}} style={{flex:1,minHeight:61,borderRadius:18,backgroundColor:session===n?c.accent:timerSurface,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:session===n?c.accent:c.line}}>
            <Text style={{fontSize:18,fontWeight:'900',color:session===n?'#FFFFFF':c.ink}}>{n}</Text>
            <Text style={{fontSize:7,fontWeight:'900',letterSpacing:1,color:session===n?'#F1ECFF':c.muted,marginTop:2}}>МИН</Text>
          </MotionTouchable>)}
        </View>
      </View>

      <View style={{marginBottom:16}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:c.muted,marginBottom:10}}>ТВОЯ СТАТИСТИКА</Text>
        <View style={{flexDirection:'row',gap:8}}>
          {[{v:String(focusSessions),t:'СЕССИИ',icon:'checkmark-circle-outline' as const},{v:String(focusMinutes),t:'МИНУТЫ',icon:'time-outline' as const},{v:String(xp),t:'ОПЫТ XP',icon:'flash-outline' as const}].map(x=><View key={x.t} style={{flex:1,minHeight:88,borderRadius:18,backgroundColor:timerSurface,borderWidth:1,borderColor:c.line,padding:11,justifyContent:'space-between'}}>
            <Ionicons name={x.icon} size={15} color={c.accent}/>
            <View>
              <Text style={{fontSize:21,fontWeight:'900',letterSpacing:-.7,color:c.ink}}>{x.v}</Text>
              <Text style={{fontSize:7,fontWeight:'900',letterSpacing:.8,color:c.muted,marginTop:3}}>{x.t}</Text>
            </View>
          </View>)}
        </View>
      </View>
      <Text style={muted({fontSize:9,lineHeight:15})}>Занимайся в комфортном темпе. Небольшие регулярные шаги важнее спешки.</Text>
    </>;
  };

  const achievements=()=>{
    const items=[
      {icon:'checkmark-circle-outline',name:'Первый шаг',detail:'Выполни первое задание',unlocked:done>=1,progress:Math.min(done,1),target:1},
      {icon:'book-outline',name:'Карта знаний',detail:'Заверши 5 учебных тем',unlocked:completedTopics.length>=5,progress:Math.min(completedTopics.length,5),target:5},
      {icon:'sparkles-outline',name:'Любознательность',detail:'Дай первый верный ответ',unlocked:quizCorrect>=1,progress:Math.min(quizCorrect,1),target:1},
      {icon:'trophy-outline',name:'Знаток',detail:'Дай 10 верных ответов',unlocked:quizCorrect>=10,progress:Math.min(quizCorrect,10),target:10},
      {icon:'journal-outline',name:'Своя история',detail:'Создай первую запись',unlocked:notes.length>=1,progress:Math.min(notes.length,1),target:1},
      {icon:'timer-outline',name:'Первый фокус',detail:'Заверши сессию концентрации',unlocked:focusSessions>=1,progress:Math.min(focusSessions,1),target:1},
      {icon:'time-outline',name:'Ритм учёбы',detail:'Заверши 5 сессий фокуса',unlocked:focusSessions>=5,progress:Math.min(focusSessions,5),target:5},
      {icon:'flash-outline',name:'Сто XP',detail:'Набери 100 очков опыта',unlocked:xp>=100,progress:Math.min(xp,100),target:100}
    ];
    const unlocked=items.filter(item=>item.unlocked).length;
    const progress=Math.round(unlocked/items.length*100);
    const next=items.find(item=>!item.unlocked);
    return <>
      {title('Твой путь','Каждый небольшой шаг становится частью большого результата.')}
      <LinearGradient colors={theme==='dark'?['#39334E','#29243A']:['#7964B5','#51427F']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:19,borderRadius:27,marginBottom:20,overflow:'hidden'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View>
            <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.8,color:'#EDE6FF'}}>ТВОЙ УРОВЕНЬ</Text>
            <Text style={{fontSize:38,lineHeight:44,fontWeight:'900',letterSpacing:-1.5,color:'#FFFFFF',marginTop:5}}>{Math.floor(xp/100)+1}</Text>
            <Text style={{fontSize:10,fontWeight:'700',color:'#EDE6FF',marginTop:2}}>Уровень развития</Text>
          </View>
          <View style={{width:76,height:76,borderRadius:38,borderWidth:5,borderColor:'rgba(255,255,255,.32)',alignItems:'center',justifyContent:'center',backgroundColor:'rgba(255,255,255,.12)'}}>
            <Text style={{fontSize:18,fontWeight:'900',color:'#FFFFFF'}}>{progress}%</Text>
            <Text style={{fontSize:7,fontWeight:'900',color:'#EDE6FF',letterSpacing:.6}}>ОТКРЫТО</Text>
          </View>
        </View>
        <View style={{height:1,backgroundColor:'rgba(255,255,255,.22)',marginVertical:15}}/>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{fontSize:11,fontWeight:'800',color:'#FFFFFF'}}>{xp} XP накоплено</Text>
          <Text style={{fontSize:9,fontWeight:'700',color:'#EDE6FF'}}>{xp%100}/100 до следующего уровня</Text>
        </View>
        <View style={{height:6,borderRadius:8,backgroundColor:'rgba(255,255,255,.2)',overflow:'hidden',marginTop:9}}>
          <View style={{height:6,width:(xp%100+'%') as `${number}%`,borderRadius:8,backgroundColor:'#FFFFFF'}}/>
        </View>
      </LinearGradient>
      <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginBottom:12}}>
        <View>
          <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.5})}>Коллекция достижений</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>Твои учебные этапы и победы</Text>
        </View>
        <Text style={{fontSize:12,fontWeight:'900',color:c.accent}}>{unlocked}/{items.length}</Text>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:10,marginBottom:18}}>
        {items.map((item,index)=>{
          const itemProgress=Math.round(item.progress/item.target*100);
          return <AnimatedReveal key={item.name} delay={index*35}>
            <View style={{width:'48.5%',minHeight:158,padding:13,borderRadius:22,backgroundColor:c.card,borderWidth:1,borderColor:item.unlocked?c.accent:c.line,justifyContent:'space-between'}}>
              <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
                <View style={{width:43,height:43,borderRadius:16,backgroundColor:item.unlocked?c.soft:c.bg,alignItems:'center',justifyContent:'center'}}>
                  <Ionicons name={item.unlocked?'checkmark':item.icon as any} size={20} color={item.unlocked?c.accent:c.muted}/>
                </View>
                <View style={{width:37,height:37,borderRadius:19,borderWidth:3,borderColor:item.unlocked?c.accent:c.line,alignItems:'center',justifyContent:'center'}}>
                  <Text style={{fontSize:9,fontWeight:'900',color:item.unlocked?c.accent:c.muted}}>{itemProgress}%</Text>
                </View>
              </View>
              <View style={{marginTop:12}}>
                <Text style={text({fontSize:12,fontWeight:'900'})}>{item.name}</Text>
                <Text style={muted({fontSize:9,lineHeight:14,marginTop:4,minHeight:28})}>{item.detail}</Text>
                <View style={{height:4,borderRadius:5,backgroundColor:c.line,overflow:'hidden',marginTop:8}}>
                  <View style={{height:4,width:(itemProgress+'%') as `${number}%`,backgroundColor:c.accent,borderRadius:5}}/>
                </View>
              </View>
            </View>
          </AnimatedReveal>;
        })}
      </View>
      {next?<View style={{padding:15,borderRadius:21,backgroundColor:c.soft,flexDirection:'row',alignItems:'center',gap:11}}>
        <View style={{width:38,height:38,borderRadius:14,backgroundColor:c.card,alignItems:'center',justifyContent:'center'}}><Ionicons name="flag-outline" size={17} color={c.accent}/></View>
        <View style={{flex:1}}>
          <Text style={text({fontSize:10,fontWeight:'900'})}>Ближайшая цель</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>{next.name} · {next.detail.toLowerCase()}</Text>
        </View>
        <Ionicons name="arrow-forward" size={16} color={c.accent}/>
      </View>:<View style={{padding:16,borderRadius:21,backgroundColor:c.soft,alignItems:'center'}}>
        <Ionicons name="checkmark-done-circle-outline" size={24} color={c.accent}/>
        <Text style={text({fontSize:12,fontWeight:'900',marginTop:7})}>Все достижения открыты</Text>
        <Text style={muted({fontSize:10,marginTop:3})}>Продолжай учиться и ставить новые цели.</Text>
      </View>}
    </>;
  };

  const settings=()=> <>{title('Настройки','Ничего лишнего — только то, что помогает учиться.')}
    <View style={{paddingTop:5,paddingBottom:20,borderBottomWidth:1,borderColor:c.line,marginBottom:23}}>
      <Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:2})}>STUDY WITH LOVE</Text>
      <Text style={text({fontSize:23,fontWeight:'900',letterSpacing:-.8,marginTop:6})}>Твоё пространство.</Text>
      <Text style={muted({fontSize:10,marginTop:5})}>Версия {Constants.expoConfig?.version||'1.0.55'}</Text>
      <Text style={muted({fontSize:10,lineHeight:16,marginTop:13})}>{updateStatus}</Text>
      <MotionTouchable disabled={updating} onPress={checkAndInstallUpdate} style={{alignSelf:'flex-start',marginTop:12,paddingHorizontal:15,paddingVertical:10,borderRadius:18,backgroundColor:c.soft,flexDirection:'row',alignItems:'center',gap:8,opacity:updating?0.6:1}}>
        <Ionicons name={updating?'time-outline':'download-outline'} size={15} color={c.accent}/>
        <Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>{updating?'Проверяем…':'Проверить обновления'}</Text>
      </MotionTouchable>
    </View>
    <View style={{marginBottom:25}}>
      <Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:2,marginBottom:13})}>ЦВЕТОВАЯ ТЕМА</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
        {([{id:'lavender',name:'Лаванда',col:'#8068D8'},{id:'dark',name:'Ночь',col:'#B6A8FF'},{id:'gold',name:'Песок',col:'#B58B45'},{id:'rose',name:'Роза',col:'#C17BA4'}] as const).map(t=><MotionTouchable key={t.id} onPress={()=>setTheme(t.id)} style={{paddingHorizontal:13,paddingVertical:10,borderRadius:18,borderWidth:1.5,borderColor:theme===t.id?c.accent:c.line,backgroundColor:theme===t.id?c.soft:c.card,flexDirection:'row',alignItems:'center',gap:8}}>
          <View style={{width:11,height:11,borderRadius:6,backgroundColor:t.col}}/>
          <Text style={{fontSize:10,fontWeight:'800',color:theme===t.id?c.accent:c.ink}}>{t.name}</Text>
          {theme===t.id&&<Ionicons name="checkmark" size={13} color={c.accent}/>}
        </MotionTouchable>)}
      </View>
    </View>
    <View style={{marginBottom:25}}>
      <Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:2,marginBottom:4})}>ПОВЕДЕНИЕ</Text>
      {[{name:'Уведомления',desc:'Напоминания о занятиях',icon:'notifications-outline' as const,value:notifications,toggle:()=>setNotifications(v=>!v)}].map(item=><MotionTouchable key={item.name} onPress={item.toggle} style={{minHeight:65,borderBottomWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:12}}>
        <Ionicons name={item.icon} size={19} color={c.accent}/>
        <View style={{flex:1}}>
          <Text style={text({fontSize:12,fontWeight:'800'})}>{item.name}</Text>
          <Text style={muted({fontSize:9,marginTop:3})}>{item.desc}</Text>
        </View>
        <View style={{width:39,height:23,borderRadius:15,padding:3,backgroundColor:item.value?c.accent:c.line,justifyContent:item.value?'flex-end':'flex-start'}}>
          <View style={{width:17,height:17,borderRadius:9,backgroundColor:'#FFFFFF'}}/>
        </View>
      </MotionTouchable>)}
    </View>
    <View style={{marginBottom:20}}>
      <Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:2,marginBottom:7})}>ДРУГИЕ РАЗДЕЛЫ</Text>
      {[{name:'Достижения',desc:'Уровень и личные результаты',icon:'trophy-outline' as const,go:()=>setTab('achievements')},{name:'Атмосфера',desc:'Звуки для спокойной работы',icon:'leaf-outline' as const,go:()=>setTab('atmosphere')},{name:'Дата экзамена',desc:'План подготовки',icon:'calendar-outline' as const,go:()=>setTab('exam')}].map((item,index)=><MotionTouchable key={item.name} onPress={item.go} style={{minHeight:61,borderBottomWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:12}}>
        <Text style={{fontSize:10,fontWeight:'900',color:c.muted,width:20}}>0{index+1}</Text>
        <View style={{flex:1}}>
          <Text style={text({fontSize:12,fontWeight:'800'})}>{item.name}</Text>
          <Text style={muted({fontSize:9,marginTop:3})}>{item.desc}</Text>
        </View>
        <Ionicons name={item.icon} size={17} color={c.accent}/>
        <Ionicons name="chevron-forward" size={14} color={c.muted}/>
      </MotionTouchable>)}
    </View>
  </>;
  const atmosphere=()=>{
    const sounds=[{id:'rain',name:'Дождь',icon:'rainy-outline',desc:'Мягкий ритм капель',tone:'#DCE8F2'},{id:'forest',name:'Лес',icon:'leaf-outline',desc:'Тихая природная атмосфера',tone:'#DFEDE3'},{id:'ocean',name:'Океан',icon:'water-outline',desc:'Ровный шум волн',tone:'#DFE9F3'},{id:'focus',name:'Белый шум',icon:'radio-outline',desc:'Нейтральный фон',tone:'#E9E4F4'}] as const;
    const selected=sounds.find(item=>item.id===atmosphereChoice)||sounds[0];
    return <>
      {title('Атмосфера','Небольшая пауза, чтобы настроиться на учёбу.')}
      <LinearGradient colors={theme==='dark'?['#39334E','#252238']:['#6E65B9','#47417F']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:20,borderRadius:27,marginBottom:21,overflow:'hidden'}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.8,color:'#E9E3FF'}}>ТВОЁ НАСТРОЕНИЕ</Text>
        <View style={{flexDirection:'row',alignItems:'center',marginTop:20,gap:15}}>
          <View style={{width:76,height:76,borderRadius:27,backgroundColor:'rgba(255,255,255,.15)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.2)'}}>
            <Ionicons name={selected.icon} size={34} color="#FFFFFF"/>
          </View>
          <View style={{flex:1}}>
            <Text style={{fontSize:25,fontWeight:'900',letterSpacing:-.8,color:'#FFFFFF'}}>{selected.name}</Text>
            <Text style={{fontSize:10,lineHeight:16,color:'#E9E3FF',marginTop:5}}>{selected.desc}</Text>
            <View style={{alignSelf:'flex-start',marginTop:10,paddingHorizontal:10,paddingVertical:5,borderRadius:13,backgroundColor:'rgba(255,255,255,.16)'}}>
              <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.8,color:'#FFFFFF'}}>ВЫБРАНО</Text>
            </View>
          </View>
        </View>
        <View style={{height:1,backgroundColor:'rgba(255,255,255,.2)',marginTop:19,marginBottom:13}}/>
        <Text style={{fontSize:10,lineHeight:16,color:'#F0ECFF'}}>Выбранный режим меняет оформление этой страницы. Аудиодорожки пока не подключены.</Text>
      </LinearGradient>
      <View style={{marginBottom:12}}>
        <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Выбери атмосферу</Text>
        <Text style={muted({fontSize:10,marginTop:4})}>Четыре спокойных визуальных режима</Text>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:10,marginBottom:18}}>
        {sounds.map(item=><MotionTouchable key={item.id} onPress={()=>setAtmosphereChoice(item.id)} style={{width:'48.5%',minHeight:130,padding:14,borderRadius:22,backgroundColor:c.card,borderWidth:1.5,borderColor:atmosphereChoice===item.id?c.accent:c.line,justifyContent:'space-between'}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <View style={{width:43,height:43,borderRadius:16,backgroundColor:theme==='dark'?c.soft:item.tone,alignItems:'center',justifyContent:'center'}}>
              <Ionicons name={item.icon} size={21} color={c.accent}/>
            </View>
            {atmosphereChoice===item.id&&<Ionicons name="checkmark-circle" size={18} color={c.accent}/>}
          </View>
          <View style={{marginTop:14}}>
            <Text style={text({fontSize:13,fontWeight:'900'})}>{item.name}</Text>
            <Text style={muted({fontSize:9,lineHeight:14,marginTop:4})}>{item.desc}</Text>
          </View>
        </MotionTouchable>)}
      </View>
      <View style={{padding:15,borderRadius:21,backgroundColor:c.soft,flexDirection:'row',alignItems:'flex-start',gap:11}}>
        <Ionicons name="information-circle-outline" size={19} color={c.accent}/>
        <Text style={muted({fontSize:10,flex:1,lineHeight:16})}>Это визуальные режимы оформления. Не отображаю фиктивный плеер и не обещаю воспроизведение звука, пока аудиофайлы не подключены.</Text>
      </View>
    </>;
  };
  const exam=()=>{
    const parsed=/^([0-9]{2})\.([0-9]{2})\.([0-9]{4})$/.exec(examDate);
    let remaining:number|null=null;
    let validDate:Date|null=null;
    if(parsed){
      const day=Number(parsed[1]),month=Number(parsed[2]),year=Number(parsed[3]);
      const target=new Date(year,month-1,day);
      if(target.getFullYear()===year&&target.getMonth()===month-1&&target.getDate()===day){
        target.setHours(0,0,0,0);
        const today=new Date();today.setHours(0,0,0,0);
        remaining=Math.ceil((target.getTime()-today.getTime())/86400000);
        validDate=target;
      }
    }
    const dateLabel=validDate?validDate.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):'Дата пока не выбрана';
    const milestones=[{n:'30 дней',at:30},{n:'7 дней',at:7},{n:'1 день',at:1},{n:'День экзамена',at:0}];
    return <>
      {title('Экзамен','Планируй подготовку спокойно — шаг за шагом.')}
      <View style={{paddingTop:5,paddingBottom:22,borderBottomWidth:1,borderColor:c.line,marginBottom:21}}>
        <Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:2})}>ТВОЯ ДАТА</Text>
        <Text style={text({fontSize:23,fontWeight:'900',letterSpacing:-.8,marginTop:7})}>{dateLabel}</Text>
        <View style={{flexDirection:'row',alignItems:'flex-end',gap:9,marginTop:14}}>
          <Text style={{fontSize:68,lineHeight:74,fontWeight:'900',letterSpacing:-4,color:c.accent}}>{remaining===null?'—':Math.max(0,remaining)}</Text>
          <Text style={muted({fontSize:11,fontWeight:'800',marginBottom:12})}>{remaining===null?'дней до старта':remaining<0?'дней с даты экзамена':remaining===0?'экзамен сегодня':remaining===1?'день остался':'дней осталось'}</Text>
        </View>
        <Text style={muted({fontSize:10,lineHeight:16,marginTop:12})}>{remaining===null?'Добавь дату ниже, и здесь появится обратный отсчёт.':remaining<0?'Дата прошла. Если готовишься к другому экзамену, укажи новую.':remaining===0?'Сегодня важный день. Доверься своей подготовке.':remaining<=7?'Финальный этап: повторяй ключевые темы и оставляй время на отдых.':'Есть время распределить темы и заниматься регулярно, без спешки.'}</Text>
      </View>
      <View style={{marginBottom:23}}>
        <Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:2,marginBottom:12})}>ОБРАТНЫЙ ОТСЧЁТ</Text>
        {milestones.map((item,index)=>{
          const reached=remaining!==null&&remaining>=0&&remaining<=item.at;
          const passed=remaining!==null&&remaining<0;
          return <View key={item.n} style={{flexDirection:'row',minHeight:54}}>
            <View style={{width:27,alignItems:'center'}}>
              <View style={{width:17,height:17,borderRadius:9,backgroundColor:reached?c.accent:c.card,borderWidth:1.5,borderColor:reached?c.accent:c.line,alignItems:'center',justifyContent:'center'}}>
                {reached&&<Ionicons name="checkmark" size={11} color="#FFFFFF"/>}
              </View>
              {index!==milestones.length-1&&<View style={{width:1,flex:1,backgroundColor:c.line,marginVertical:3}}/>}
            </View>
            <View style={{flex:1,paddingBottom:13,paddingLeft:8,flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between'}}>
              <Text style={text({fontSize:11,fontWeight:'800'})}>{item.n}</Text>
              <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.6,color:reached?c.accent:c.muted}}>{reached?'ПРОЙДЕНО':passed?'ДАТА ПРОШЛА':'ВПЕРЕДИ'}</Text>
            </View>
          </View>;
        })}
      </View>
      <View style={{paddingTop:17,borderTopWidth:1,borderColor:c.line,marginBottom:20}}>
        <Text style={text({fontSize:16,fontWeight:'900',letterSpacing:-.4})}>Установить дату</Text>
        <Text style={muted({fontSize:10,marginTop:4,marginBottom:13})}>Введи день, месяц и год</Text>
        <TextInput value={examDate} onChangeText={setExamDate} placeholder="ДД.ММ.ГГГГ" placeholderTextColor={c.muted} keyboardType="numbers-and-punctuation" maxLength={10} style={{backgroundColor:c.card,borderRadius:17,paddingHorizontal:15,paddingVertical:14,color:c.ink,fontSize:16,fontWeight:'800',letterSpacing:1.4,borderWidth:1,borderColor:c.line}}/>
        {examDate.length>0&&!validDate&&<Text style={{color:'#C45D70',fontSize:10,marginTop:8}}>Неверная дата. Пример: 15.06.2027.</Text>}
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:11}}>
          <Text style={muted({fontSize:9,flex:1,lineHeight:14})}>Сохраняется автоматически на устройстве.</Text>
          <MotionTouchable onPress={()=>setExamDate('')} style={{paddingHorizontal:13,paddingVertical:8,borderRadius:15,backgroundColor:c.soft}}><Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>Сбросить</Text></MotionTouchable>
        </View>
      </View>
    </>;
  };

  const current=tab==='home'?home():tab==='lessons'?lessons():tab==='quiz'?quiz():tab==='diary'?diary():tab==='timer'?timer():tab==='settings'?settings():tab==='atmosphere'?atmosphere():tab==='exam'?exam():achievements();

  return <SafeAreaView style={[styles.safe,{backgroundColor:c.bg}]}><StatusBar barStyle={theme==='dark'?'light-content':'dark-content'} backgroundColor={c.bg}/><Animated.View style={{flex:1,opacity:screenFade,transform:[{translateY:screenOffset}]}}><ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{current}</ScrollView></Animated.View><View style={styles.navOuter}><BlurView intensity={theme==='dark'?34:38} tint={theme==='dark'?'dark':'light'} experimentalBlurMethod="dimezisBlurView" style={[styles.nav,{borderColor:c.line,backgroundColor:theme==='dark'?'rgba(37,34,45,.94)':'rgba(255,255,255,.92)'}]}>{nav.map(t=><MotionTouchable key={t.id} onPress={()=>setTab(t.id)} activeOpacity={.75} style={styles.navItem}><View style={[styles.navIcon,{backgroundColor:tab===t.id?c.soft:'transparent'}]}><Ionicons name={t.icon} size={22} color={tab===t.id?c.accent:c.muted}/>{tab===t.id&&<View style={[styles.navDot,{backgroundColor:c.accent}]}/>}</View></MotionTouchable>)}</BlurView></View></SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1},topbar:{paddingHorizontal:21,paddingTop:10,paddingBottom:13,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},gear:{width:42,height:42,borderRadius:15,alignItems:'center',justifyContent:'center'},scroll:{paddingHorizontal:19,paddingBottom:112},text:{},muted:{},card:{borderRadius:17,borderWidth:0,padding:18},hero:{borderRadius:27,padding:22,minHeight:202,flexDirection:'row',alignItems:'center',overflow:'hidden',marginBottom:25,elevation:5,shadowColor:'#7560C5',shadowOpacity:.2,shadowRadius:18,shadowOffset:{width:0,height:9}},heroTitle:{fontSize:32,lineHeight:36,fontWeight:'900',color:'#fff',letterSpacing:-1.15,marginTop:13},heroSub:{fontSize:11,lineHeight:17,color:'#F0EBFF',marginTop:9,maxWidth:205},heroArt:{width:82,height:82,borderRadius:28,backgroundColor:'rgba(255,255,255,.18)',alignItems:'center',justifyContent:'center',transform:[{rotate:'-8deg'}],borderWidth:1,borderColor:'rgba(255,255,255,.24)'},heroOrb:{position:'absolute',width:16,height:16,borderRadius:15,backgroundColor:'#F8DDF5',right:-7,bottom:1},rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:13},stats:{flexDirection:'row',gap:7,marginBottom:15},stat:{flex:1,minHeight:76,borderRadius:17,borderWidth:1,paddingHorizontal:8,paddingVertical:9,flexDirection:'row',alignItems:'center',gap:7},statIcon:{width:29,height:29,borderRadius:17,alignItems:'center',justifyContent:'center'},dailyPlan:{borderWidth:1,borderRadius:21,padding:16,marginBottom:24},planCount:{minWidth:46,height:38,borderRadius:18,alignItems:'center',justifyContent:'center',paddingHorizontal:8},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:12},tile:{width:'48%',minHeight:104,borderRadius:20,borderWidth:1,padding:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},tileIcon:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},achievementBanner:{borderRadius:18,padding:15,flexDirection:'row',alignItems:'center',marginTop:7},primary:{width:'100%',minHeight:49,borderRadius:16,overflow:'hidden',marginTop:14},primaryGradient:{minHeight:49,borderRadius:16,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8},primaryText:{color:'#fff',fontSize:12,fontWeight:'800'},track:{height:7,borderRadius:15,overflow:'hidden',marginTop:13},fill:{height:7,borderRadius:15},task:{minHeight:59,borderRadius:16,borderWidth:1,paddingHorizontal:14,marginBottom:9,flexDirection:'row',alignItems:'center',gap:12},checkbox:{width:22,height:22,borderRadius:15,borderWidth:1.5,alignItems:'center',justifyContent:'center'},row:{flexDirection:'row',gap:8,marginBottom:13},pill:{minHeight:39,borderWidth:1,borderRadius:16,alignItems:'center',justifyContent:'center',paddingHorizontal:8},answer:{minHeight:54,borderWidth:1,borderRadius:16,marginTop:9,paddingHorizontal:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},answerLetter:{width:27,height:27,borderRadius:16,alignItems:'center',justifyContent:'center'},quizScore:{borderRadius:16,padding:15,flexDirection:'row',alignItems:'center',marginBottom:17},scoreDivider:{width:1,height:38,backgroundColor:'rgba(120,105,150,.2)',marginHorizontal:20},quizFeedback:{borderRadius:14,padding:12,marginTop:13,flexDirection:'row',alignItems:'center',gap:10},tip:{padding:16,borderRadius:17,flexDirection:'row',alignItems:'center',gap:12},timerRing:{width:220,height:220,borderRadius:110,borderWidth:10,alignItems:'center',justifyContent:'center',marginVertical:12},timerProgress:{position:'absolute',width:220,height:220,borderRadius:110,borderWidth:10,borderLeftColor:'transparent',borderBottomColor:'transparent',transform:[{rotate:'-45deg'}]},badgeCard:{width:'48%',minHeight:142,borderWidth:1,borderRadius:19,alignItems:'center',justifyContent:'center',padding:12},achievementHero:{borderRadius:22,padding:17,flexDirection:'row',alignItems:'center',gap:16,marginBottom:17},achievementProgress:{width:82,height:82,borderRadius:41,backgroundColor:'rgba(255,255,255,.7)',alignItems:'center',justifyContent:'center'},profile:{borderRadius:20,borderWidth:1,padding:14,flexDirection:'row',alignItems:'center',gap:13},themeGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},searchBox:{minHeight:45,borderRadius:14,borderWidth:1,paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:9,marginBottom:13},diarySummary:{borderRadius:21,padding:17,flexDirection:'row',alignItems:'center',marginBottom:17},diarySummaryIcon:{width:58,height:58,borderRadius:20,alignItems:'center',justifyContent:'center'},themeChoice:{width:'48%',borderWidth:1,borderRadius:16,padding:10,position:'relative'},settingRow:{minHeight:57,borderRadius:16,borderWidth:1,paddingHorizontal:14,marginBottom:9,flexDirection:'row',alignItems:'center'},switch:{width:39,height:23,borderRadius:15,padding:3,flexDirection:'row',alignItems:'center'},switchDot:{width:17,height:17,borderRadius:16,backgroundColor:'#fff'},navOuter:{position:'absolute',left:0,right:0,bottom:8,zIndex:30,elevation:30,paddingHorizontal:19,paddingTop:5,paddingBottom:0,backgroundColor:'transparent'},nav:{height:70,borderWidth:1,borderRadius:27,overflow:'hidden',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:7,elevation:12,shadowColor:'#514477',shadowOpacity:.16,shadowRadius:18,shadowOffset:{width:0,height:7}},navDot:{position:'absolute',width:4,height:4,borderRadius:2,bottom:1},navItem:{flex:1,alignItems:'center',justifyContent:'center',height:'100%'},navIcon:{width:51,height:47,borderRadius:25,alignItems:'center',justifyContent:'center'},diaryHeader:{borderRadius:16,padding:19,flexDirection:'row',alignItems:'center',marginBottom:15},diaryHeaderIcon:{width:66,height:66,borderRadius:23,backgroundColor:'rgba(255,255,255,.65)',alignItems:'center',justifyContent:'center'},diaryComposer:{borderRadius:16,borderWidth:1,padding:16},diaryInput:{minHeight:118,borderRadius:17,borderWidth:1,padding:14,fontSize:13,lineHeight:21,marginTop:13},diarySave:{height:46,borderRadius:15,marginTop:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},diaryListHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:11},diaryCount:{width:37,height:37,borderRadius:18,alignItems:'center',justifyContent:'center'},diaryEmpty:{borderWidth:1,borderRadius:21,padding:24,alignItems:'center',marginTop:5},diaryEntry:{borderWidth:1,borderRadius:16,padding:15,marginBottom:10},diaryEntryTop:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:11},diaryDateIcon:{width:29,height:29,borderRadius:17,alignItems:'center',justifyContent:'center'},diaryAction:{width:30,height:30,borderRadius:17,alignItems:'center',justifyContent:'center'}
});