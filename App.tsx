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
  lavender: { bg:'#F1EFE8', card:'#FFFEFA', ink:'#191A22', muted:'#777985', accent:'#6654D9', soft:'#E7E2F8', line:'#DCD9D0' },
  dark: { bg:'#15161B', card:'#202127', ink:'#F7F5EF', muted:'#A4A3AD', accent:'#B6A8FF', soft:'#302C42', line:'#373741' },
  gold: { bg:'#F3EFE5', card:'#FFFDF7', ink:'#252018', muted:'#847B6C', accent:'#A77932', soft:'#EDE2CD', line:'#DED5C5' },
  rose: { bg:'#FCF5F8', card:'#FFFFFF', ink:'#342631', muted:'#9B8794', accent:'#C17BA4', soft:'#F7E7F0', line:'#F2E8EE' }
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

  const home=()=> {
    const today=new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
    const progress=Math.min(100,Math.round(done/5*100));
    const shortcuts=[
      {id:'lessons' as Tab,title:'Мои уроки',sub:'Предметы и темы',icon:'book-outline' as const,tint:'#E8E3FA'},
      {id:'quiz' as Tab,title:'Викторина',sub:'Проверь знания',icon:'sparkles-outline' as const,tint:'#F5EBDD'},
      {id:'diary' as Tab,title:'Дневник',sub:'Запиши мысли',icon:'journal-outline' as const,tint:'#E4EEE8'},
      {id:'timer' as Tab,title:'Фокус',sub:'Время для себя',icon:'timer-outline' as const,tint:'#E8EAF4'}
    ];
    return <>
      <View style={{paddingTop:5,marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View>
            <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2.1,color:c.accent}}>STUDY WITH LOVE</Text>
            <Text style={muted({fontSize:11,marginTop:5})}>{today}</Text>
          </View>
          <MotionTouchable onPress={()=>setTab('settings')} style={{width:44,height:44,borderRadius:22,backgroundColor:c.card,borderWidth:1,borderColor:c.line,alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="settings-outline" size={19} color={c.ink}/>
          </MotionTouchable>
        </View>
        <Text style={text({fontSize:31,fontWeight:'900',letterSpacing:-1.4,lineHeight:37,marginTop:20})}>Твой день.{ '\n' }Твой темп.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:7,maxWidth:285})}>Учись спокойно, двигайся постепенно и отмечай каждый свой результат.</Text>
      </View>

      <LinearGradient colors={theme==='dark'?['#39334E','#252238']:['#7665D9','#5143A9']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:27,padding:19,marginBottom:20,overflow:'hidden'}}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
          <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:18,backgroundColor:'rgba(255,255,255,0.16)'}}>
            <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.1,color:'#F5F1FF'}}>ПЛАН НА СЕГОДНЯ</Text>
          </View>
          <Text style={{fontSize:10,fontWeight:'900',letterSpacing:1,color:'#E8E1FF'}}>УРОВЕНЬ {Math.floor(xp/100)+1}</Text>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:22}}>
          <View style={{flex:1}}>
            <Text style={{fontSize:43,lineHeight:48,fontWeight:'900',letterSpacing:-2,color:'#FFFFFF'}}>{String(done).padStart(2,'0')}<Text style={{fontSize:17,color:'#D8D0F5'}}> / 05</Text></Text>
            <Text style={{fontSize:11,fontWeight:'700',color:'#E7E1FA',marginTop:4}}>шагов уже позади</Text>
          </View>
          <View style={{width:70,height:70,borderRadius:35,borderWidth:5,borderColor:'rgba(255,255,255,0.24)',alignItems:'center',justifyContent:'center',backgroundColor:'rgba(255,255,255,0.08)'}}>
            <Text style={{fontSize:15,fontWeight:'900',color:'#FFFFFF'}}>{progress}%</Text>
          </View>
        </View>
        <View style={{height:7,borderRadius:8,backgroundColor:'rgba(255,255,255,0.2)',marginTop:18,overflow:'hidden'}}>
          <View style={{height:7,width:(progress+'%') as `${number}%`,borderRadius:8,backgroundColor:'#FFFFFF'}}/>
        </View>
        <Text style={{fontSize:11,lineHeight:17,color:'#EEE9FF',marginTop:13}}>{done===5?'План выполнен — отличный результат!':done===0?'Начни с одного небольшого шага. Ты справишься.':'Ты уже продвигаешься. Продолжай в комфортном темпе.'}</Text>
        <MotionTouchable onPress={()=>setTab('lessons')} style={{marginTop:17,minHeight:43,paddingHorizontal:16,borderRadius:22,alignSelf:'flex-start',backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',gap:9}}>
          <Text style={{fontSize:11,fontWeight:'900',color:'#403477'}}>Открыть занятия</Text>
          <Ionicons name="arrow-forward" size={15} color="#403477"/>
        </MotionTouchable>
      </LinearGradient>

      <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginBottom:11}}>
        <View>
          <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Твои результаты</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>Всё важное — в одном месте</Text>
        </View>
        <MotionTouchable onPress={()=>setTab('achievements')} style={{paddingVertical:5,paddingHorizontal:9,borderRadius:15,backgroundColor:c.soft}}>
          <Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>Подробнее</Text>
        </MotionTouchable>
      </View>
      <View style={{flexDirection:'row',gap:9,marginBottom:23}}>
        {[{v:String(done),t:'ШАГОВ',s:'сегодня',ic:'checkmark-circle-outline' as const},{v:String(xp),t:'ОПЫТ',s:'всего XP',ic:'flash-outline' as const},{v:String(notes.length),t:'ЗАПИСИ',s:'в дневнике',ic:'journal-outline' as const}].map(item=><View key={item.t} style={{flex:1,minHeight:105,padding:12,borderRadius:19,backgroundColor:c.card,borderWidth:1,borderColor:c.line}}>
          <Ionicons name={item.ic} size={17} color={c.accent}/>
          <Text style={text({fontSize:23,fontWeight:'900',letterSpacing:-.8,marginTop:10})}>{item.v}</Text>
          <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.8,color:c.muted,marginTop:3}}>{item.t}</Text>
          <Text style={muted({fontSize:9,marginTop:2})}>{item.s}</Text>
        </View>)}
      </View>

      <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginBottom:11}}>
        <View>
          <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Твоё пространство</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>Выбери следующий шаг</Text>
        </View>
        <Text style={{fontSize:9,fontWeight:'900',color:c.muted}}>01 / 04</Text>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:10,marginBottom:20}}>
        {shortcuts.map((item,index)=><MotionTouchable key={item.id} onPress={()=>setTab(item.id)} style={{width:'48.5%',minHeight:116,padding:14,borderRadius:21,backgroundColor:c.card,borderWidth:1,borderColor:c.line,justifyContent:'space-between'}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <View style={{width:37,height:37,borderRadius:14,backgroundColor:theme==='dark'?c.soft:item.tint,alignItems:'center',justifyContent:'center'}}>
              <Ionicons name={item.icon} size={19} color={c.accent}/>
            </View>
            <Ionicons name="arrow-forward-outline" size={15} color={c.muted}/>
          </View>
          <View style={{marginTop:12}}>
            <Text style={text({fontSize:12,fontWeight:'900'})}>{item.title}</Text>
            <Text style={muted({fontSize:9,marginTop:3})}>{item.sub}</Text>
          </View>
        </MotionTouchable>)}
      </View>

      <MotionTouchable onPress={()=>setTab('timer')} style={{padding:16,borderRadius:22,backgroundColor:c.soft,flexDirection:'row',alignItems:'center',gap:13,marginBottom:12}}>
        <View style={{width:43,height:43,borderRadius:16,backgroundColor:c.card,alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="timer-outline" size={21} color={c.accent}/>
        </View>
        <View style={{flex:1}}>
          <Text style={text({fontSize:12,fontWeight:'900'})}>Время для концентрации</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>{focusSessions} завершённых сессий · {focusMinutes} минут</Text>
        </View>
        <Ionicons name="arrow-forward" size={17} color={c.accent}/>
      </MotionTouchable>
      <MotionTouchable onPress={()=>setTab('atmosphere')} style={{padding:15,borderRadius:22,backgroundColor:c.card,borderWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:12,marginBottom:8}}>
        <View style={{width:40,height:40,borderRadius:15,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="leaf-outline" size={20} color={c.accent}/>
        </View>
        <View style={{flex:1}}>
          <Text style={text({fontSize:12,fontWeight:'900'})}>Настрой атмосферу</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>Спокойное место для продуктивной учёбы</Text>
        </View>
        <Ionicons name="arrow-forward" size={16} color={c.muted}/>
      </MotionTouchable>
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
    const toggleTopic=(topic:string)=>{const key=topicKey(topic);const done=completedTopics.includes(key);setCompletedTopics(items=>done?items.filter(x=>x!==key):[...items,key]);if(!done)setXp(v=>v+2);};
    const removeSubject=()=>{if(!active||active.id==='math'||active.id==='english')return;Alert.alert('Удалить предмет?',`«${active.name}» и его список тем будут удалены.`,[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>{setSubjects(items=>items.filter(x=>x.id!==active.id));setCompletedTopics(items=>items.filter(x=>!x.startsWith(active.id+':')));setSelectedSubject(subjects.find(x=>x.id!==active.id)?.id||'math');}}]);};
    return <>
      <View style={{paddingTop:8,marginBottom:20}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:2,color:c.accent}}>LEARNING / LIBRARY</Text>
        <Text style={text({fontSize:35,fontWeight:'900',letterSpacing:-1.8,lineHeight:39,marginTop:12})}>Твоя карта{ '\\n' }знаний.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:9,maxWidth:300})}>Собирай предметы, разбивай большие цели на темы и отмечай каждый пройденный шаг.</Text>
      </View>
      <View style={{backgroundColor:c.ink,padding:20,borderRadius:25,marginBottom:21}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.7,color:'#C7B9FF'}}>УЧЕБНАЯ БИБЛИОТЕКА</Text>
        <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginTop:15}}>
          <View><Text style={{fontSize:30,fontWeight:'900',color:'#FFFFFF'}}>{subjects.length}</Text><Text style={{fontSize:9,fontWeight:'800',letterSpacing:1,color:'rgba(255,255,255,.65)',marginTop:3}}>ПРЕДМЕТОВ</Text></View>
          <View><Text style={{fontSize:30,fontWeight:'900',color:'#FFFFFF'}}>{totalTopics}</Text><Text style={{fontSize:9,fontWeight:'800',letterSpacing:1,color:'rgba(255,255,255,.65)',marginTop:3}}>ТЕМ ВСЕГО</Text></View>
          <View><Text style={{fontSize:30,fontWeight:'900',color:'#FFFFFF'}}>{completedTopics.length}</Text><Text style={{fontSize:9,fontWeight:'800',letterSpacing:1,color:'rgba(255,255,255,.65)',marginTop:3}}>ПРОЙДЕНО</Text></View>
        </View>
      </View>
      <View style={{marginBottom:20}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
          <Text style={text({fontSize:17,fontWeight:'900'})}>Предметы</Text><Text style={muted({fontSize:9,fontWeight:'900',letterSpacing:1})}>МОЯ ПРОГРАММА</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingBottom:5}}>
          {subjects.map((item,index)=>{
            const count=item.topics.filter(t=>completedTopics.includes(item.id+':'+t)).length;
            const percent=item.topics.length?Math.round(count/item.topics.length*100):0;
            const selected=selectedSubject===item.id;
            return <MotionTouchable key={item.id} onPress={()=>{setSelectedSubject(item.id);setTopicDraft('');setTopicSearch('');}} style={{width:145,padding:13,borderWidth:1,borderColor:selected?c.accent:c.line,backgroundColor:selected?c.soft:c.card,borderRadius:15}}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontSize:9,fontWeight:'900',letterSpacing:1,color:selected?c.accent:c.muted}}>{String(index+1).padStart(2,'0')}</Text><Ionicons name={selected?'bookmark':'bookmark-outline'} size={15} color={selected?c.accent:c.muted}/></View>
              <Text numberOfLines={1} style={text({fontSize:12,fontWeight:'900',marginTop:13})}>{item.name}</Text>
              <Text style={muted({fontSize:9,marginTop:4})}>{count} из {item.topics.length} тем</Text>
              <View style={{height:4,backgroundColor:c.line,borderRadius:3,overflow:'hidden',marginTop:11}}><View style={{height:4,width:`${percent}%`,backgroundColor:c.accent,borderRadius:3}}/></View>
            </MotionTouchable>;
          })}
        </ScrollView>
      </View>
      {active&&<AnimatedReveal>
        <View style={{backgroundColor:theme==='dark'?'#29243B':'#25213A',padding:18,borderRadius:17,marginBottom:17}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.6,color:'#BDB0F4'}}>ТЕКУЩИЙ ПРЕДМЕТ</Text>
            <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Ionicons name="checkmark-circle-outline" size={14} color="#BDB0F4"/><Text style={{fontSize:9,fontWeight:'800',color:'#D8D1EC'}}>{progress}% ЗАВЕРШЕНО</Text></View>
          </View>
          <Text style={{fontSize:25,fontWeight:'900',letterSpacing:-.8,color:'#FFFFFF',marginTop:13}}>{active.name}</Text>
          <View style={{height:5,backgroundColor:'rgba(255,255,255,.17)',borderRadius:4,overflow:'hidden',marginTop:16}}><View style={{height:5,width:`${progress}%`,backgroundColor:'#B9A8FF',borderRadius:4}}/></View>
          <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:8}}><Text style={{fontSize:9,color:'#C8C1DB'}}>{completedCount} пройдено</Text><Text style={{fontSize:9,color:'#C8C1DB'}}>{active.topics.length-completedCount} осталось</Text></View>
        </View>
        <View style={{marginBottom:18}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
            <Text style={text({fontSize:17,fontWeight:'900'})}>План изучения</Text><Text style={muted({fontSize:9,fontWeight:'800'})}>{active.topics.length} ТЕМ</Text>
          </View>
          <View style={{height:44,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:12,backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:14,marginBottom:10}}>
            <Ionicons name="search-outline" size={17} color={c.muted}/><TextInput value={topicSearch} onChangeText={setTopicSearch} placeholder="Найти тему в предмете..." placeholderTextColor={c.muted} style={{flex:1,color:c.ink,fontSize:11,paddingVertical:7}}/>
            {!!topicSearch&&<MotionTouchable onPress={()=>setTopicSearch('')}><Ionicons name="close-circle" size={16} color={c.muted}/></MotionTouchable>}
          </View>
          {filteredTopics.length?filteredTopics.map(({topic,index})=>{
            const done=isComplete(topic);
            return <View key={active.id+'-'+index} style={{minHeight:68,flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:c.line,backgroundColor:c.card,borderRadius:19,paddingHorizontal:12,paddingVertical:10,marginBottom:8,gap:11}}>
              <Text style={{fontSize:11,fontWeight:'900',color:c.accent,width:24}}>{String(index+1).padStart(2,'0')}</Text>
              <View style={{flex:1}}><Text style={[text({fontSize:12,fontWeight:'800'}),done?{textDecorationLine:'line-through',opacity:.58}:{}]}>{topic}</Text><Text style={muted({fontSize:9,marginTop:3})}>{done?'Тема пройдена':'Отметь, когда закончишь изучение'}</Text></View>
              <MotionTouchable onPress={()=>toggleTopic(topic)} style={{minWidth:38,minHeight:38,alignItems:'center',justifyContent:'center',backgroundColor:done?c.soft:c.card,borderRadius:14,borderWidth:1,borderColor:done?c.accent:c.line}}><Ionicons name={done?'checkmark-circle':'ellipse-outline'} size={20} color={done?c.accent:c.muted}/></MotionTouchable>
            </View>;
          }):<View style={{paddingVertical:22,alignItems:'center',borderBottomWidth:1,borderColor:c.line}}><Ionicons name="search-outline" size={24} color={c.muted}/><Text style={text({fontSize:12,fontWeight:'800',marginTop:8})}>{active.topics.length?'Темы не найдены':'Пока нет тем'}</Text><Text style={muted({fontSize:10,marginTop:4})}>{active.topics.length?'Попробуй изменить запрос.':'Добавь первую тему в свой учебный план.'}</Text></View>}
        </View>
        <View style={{backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:22,padding:16,marginBottom:17}}>
          <Text style={text({fontSize:14,fontWeight:'900'})}>Добавить тему</Text>
          <Text style={muted({fontSize:10,marginTop:4,marginBottom:10})}>Раздели предмет на понятные шаги.</Text>
          <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
            <TextInput value={topicDraft} onChangeText={setTopicDraft} placeholder="Название новой темы" placeholderTextColor={c.muted} returnKeyType="done" onSubmitEditing={addTopic} style={{flex:1,backgroundColor:c.bg,borderWidth:1,borderColor:c.line,borderRadius:17,paddingHorizontal:13,paddingVertical:12,color:c.ink,fontSize:11}}/>
            <MotionTouchable disabled={!topicDraft.trim()} onPress={addTopic} style={{width:44,height:44,backgroundColor:c.accent,alignItems:'center',justifyContent:'center',borderRadius:14,opacity:topicDraft.trim()?1:.4}}><Ionicons name="add" size={22} color="#fff"/></MotionTouchable>
          </View>
          {topicDraft.trim()&&active.topics.some(t=>t.toLowerCase()===topicDraft.trim().toLowerCase())&&<Text style={{fontSize:9,color:'#C17B45',marginTop:7}}>Такая тема уже есть в этом предмете.</Text>}
        </View>
      </AnimatedReveal>}
      <View style={{padding:15,backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:22,marginBottom:14}}>
        <Text style={text({fontSize:14,fontWeight:'900'})}>Добавить предмет</Text>
        <Text style={muted({fontSize:10,marginTop:4,marginBottom:10})}>Создай отдельный раздел для нового направления.</Text>
        <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
          <TextInput value={subjectDraft} onChangeText={setSubjectDraft} placeholder="Например, физика" placeholderTextColor={c.muted} returnKeyType="done" onSubmitEditing={addSubject} style={{flex:1,backgroundColor:c.bg,borderWidth:1,borderColor:c.line,borderRadius:14,paddingHorizontal:11,paddingVertical:12,color:c.ink,fontSize:11}}/>
          <MotionTouchable disabled={!subjectDraft.trim()} onPress={addSubject} style={{width:44,height:44,backgroundColor:c.soft,alignItems:'center',justifyContent:'center',borderRadius:14,opacity:subjectDraft.trim()?1:.4}}><Ionicons name="add" size={22} color={c.accent}/></MotionTouchable>
        </View>
      </View>
      {active&&active.id!=='math'&&active.id!=='english'&&<MotionTouchable onPress={removeSubject} style={{minHeight:42,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,marginBottom:14}}><Ionicons name="trash-outline" size={15} color={c.muted}/><Text style={muted({fontSize:10,fontWeight:'800'})}>Удалить выбранный предмет</Text></MotionTouchable>}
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
      {title('Раунд завершён','Посмотри на результат и реши, что хочешь повторить дальше.')}
      <LinearGradient colors={theme==='dark'?['#39334E','#242135']:['#7565D5','#4D428F']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:21,borderRadius:28,marginBottom:17}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.7,color:'#E9E3FF'}}>ИТОГ ТРЕНИРОВКИ</Text>
          <View style={{width:42,height:42,borderRadius:16,backgroundColor:'rgba(255,255,255,.15)',alignItems:'center',justifyContent:'center'}}><Ionicons name="trophy-outline" size={21} color="#F5E5B8"/></View>
        </View>
        <View style={{alignItems:'center',paddingVertical:21}}>
          <Text style={{fontSize:56,fontWeight:'900',letterSpacing:-2.5,color:'#FFFFFF'}}>{quizCorrect}<Text style={{fontSize:19,color:'#D9D0FF'}}> / {questions.length}</Text></Text>
          <Text style={{fontSize:11,fontWeight:'800',color:'#E7E1FA',marginTop:2}}>правильных ответов</Text>
        </View>
        <View style={{height:7,borderRadius:8,backgroundColor:'rgba(255,255,255,.2)',overflow:'hidden'}}><View style={{height:7,width:`${quizCorrect/questions.length*100}%`,borderRadius:8,backgroundColor:'#FFFFFF'}}/></View>
        <View style={{flexDirection:'row',marginTop:19}}>
          <View style={{flex:1}}><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:'#D6CFF0'}}>ОЧКИ РАУНДА</Text><Text style={{fontSize:23,fontWeight:'900',color:'#FFFFFF',marginTop:5}}>{quizScore} XP</Text></View>
          <View style={{flex:1}}><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:'#D6CFF0'}}>ЛУЧШАЯ СЕРИЯ</Text><Text style={{fontSize:23,fontWeight:'900',color:'#FFFFFF',marginTop:5}}>{quizBestStreak}</Text></View>
        </View>
      </LinearGradient>
      <View style={{padding:17,borderRadius:22,backgroundColor:c.card,borderWidth:1,borderColor:c.line,marginBottom:16}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.3,color:c.accent}}>ТВОЙ СЛЕДУЮЩИЙ ШАГ</Text>
        <Text style={text({fontSize:17,fontWeight:'900',marginTop:8})}>{quizCorrect===questions.length?'Отличный раунд — все ответы верны!':quizCorrect>=questions.length/2?'Хороший результат. Продолжай закреплять знания.':'Попробуй ещё раз — практика помогает разобраться.'}</Text>
        <Text style={muted({fontSize:10,marginTop:6})}>{subject} · {difficulty.toLowerCase()} уровень</Text>
      </View>
      <MotionTouchable onPress={resetRound} style={{minHeight:52,borderRadius:18,backgroundColor:c.accent,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9}}>
        <Ionicons name="refresh-outline" size={17} color="#FFFFFF"/><Text style={{fontSize:11,fontWeight:'900',color:'#FFFFFF'}}>Новый раунд</Text>
      </MotionTouchable>
    </>;

    return <>
      <View style={{paddingTop:7,marginBottom:17}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:2,color:c.accent}}>STUDY LAB / KNOWLEDGE CHECK</Text>
        <Text style={text({fontSize:31,fontWeight:'900',letterSpacing:-1.3,lineHeight:37,marginTop:10})}>Проверка знаний.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:7,maxWidth:300})}>Короткий раунд, понятная обратная связь и возможность улучшить свой результат.</Text>
      </View>

      <LinearGradient colors={theme==='dark'?['#39334E','#242135']:['#7565D5','#4D428F']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:17,borderRadius:25,marginBottom:17}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:'#E9E3FF'}}>ТВОЙ РАУНД</Text>
          <View style={{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:10,paddingVertical:6,borderRadius:14,backgroundColor:'rgba(255,255,255,.14)'}}><Ionicons name="flame-outline" size={14} color="#F3D59B"/><Text style={{fontSize:9,fontWeight:'900',color:'#FFF1D4'}}>{quizStreak} подряд</Text></View>
        </View>
        <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginTop:13}}>
          <View><Text style={{fontSize:30,fontWeight:'900',letterSpacing:-1,color:'#FFFFFF'}}>{quizScore}<Text style={{fontSize:11,color:'#D9D0FF'}}> XP</Text></Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:'#D8D0F0',marginTop:2}}>ОЧКИ</Text></View>
          <View style={{alignItems:'flex-end'}}><Text style={{fontSize:24,fontWeight:'900',color:'#FFFFFF'}}>{questionIndex+1}<Text style={{fontSize:12,color:'#D9D0FF'}}> / {questions.length}</Text></Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:'#D8D0F0',marginTop:2}}>ВОПРОС</Text></View>
        </View>
        <View style={{height:6,borderRadius:8,backgroundColor:'rgba(255,255,255,.2)',marginTop:14,overflow:'hidden'}}><View style={{height:6,width:`${questionIndex/questions.length*100}%`,borderRadius:8,backgroundColor:'#FFFFFF'}}/></View>
      </LinearGradient>

      <View style={{marginBottom:16}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.3,color:c.muted,marginBottom:9}}>ВЫБЕРИ ПРЕДМЕТ</Text>
        <View style={{flexDirection:'row',gap:9}}>
          {(['Математика','Английский'] as const).map(item=><MotionTouchable key={item} onPress={()=>changeSubject(item)} style={{flex:1,minHeight:52,borderRadius:17,backgroundColor:subject===item?c.soft:c.card,borderWidth:1,borderColor:subject===item?c.accent:c.line,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7}}>
            <Ionicons name={item==='Математика'?'calculator-outline':'language-outline'} size={17} color={subject===item?c.accent:c.muted}/><Text style={{fontSize:10,fontWeight:'900',color:subject===item?c.accent:c.muted}}>{item}</Text>
          </MotionTouchable>)}
        </View>
      </View>

      <View style={{marginBottom:17}}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:9}}><Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.3,color:c.muted}}>СЛОЖНОСТЬ</Text><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:c.accent}}>4 ВОПРОСА</Text></View>
        <View style={{flexDirection:'row',gap:7}}>
          {['Лёгкий','Средний','Сложный'].map(item=><MotionTouchable key={item} onPress={()=>changeDifficulty(item)} style={{flex:1,minHeight:42,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:difficulty===item?c.accent:c.card,borderWidth:1,borderColor:difficulty===item?c.accent:c.line}}>
            <Text style={{fontSize:10,fontWeight:'900',color:difficulty===item?'#FFFFFF':c.muted}}>{item}</Text>
          </MotionTouchable>)}
        </View>
      </View>

      <Animated.View style={{opacity:quizFade,transform:[{translateY:quizOffset}]}}>
        <View style={{padding:17,borderRadius:24,backgroundColor:c.card,borderWidth:1,borderColor:c.line}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:15}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
              <View style={{width:37,height:37,borderRadius:14,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name={subject==='Математика'?'calculator-outline':'language-outline'} size={18} color={c.accent}/></View>
              <View><Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:c.muted}}>{subject.toUpperCase()}</Text><Text style={text({fontSize:11,fontWeight:'900',marginTop:3})}>Задание {questionIndex+1}</Text></View>
            </View>
            <View style={{paddingHorizontal:9,paddingVertical:6,borderRadius:12,backgroundColor:c.soft}}><Text style={{fontSize:8,fontWeight:'900',color:c.accent}}>{difficulty.toUpperCase()}</Text></View>
          </View>
          <Text style={{fontSize:8,fontWeight:'900',letterSpacing:1.4,color:c.accent,marginBottom:9}}>ВОПРОС</Text>
          <Text style={text({fontSize:22,fontWeight:'900',lineHeight:29,letterSpacing:-.5,marginBottom:15})}>{currentQuestion.q}</Text>
          <View style={{gap:8}}>
            {currentQuestion.options.map((option,i)=>{
              const isCorrect=i===currentQuestion.correct,selected=answer===i;
              const bg=answer===null?c.bg:isCorrect?'#E5F4EB':selected?'#F9E9EC':c.bg;
              const border=answer===null?c.line:isCorrect?'#9ACDB0':selected?'#E3AAB4':c.line;
              const ink=answer!==null&&isCorrect?'#286744':answer!==null&&selected?'#A13F50':c.ink;
              return <MotionTouchable key={option} disabled={answer!==null} onPress={()=>{setAnswer(i);setQuizAnswered(v=>v+1);if(isCorrect){setQuizScore(v=>v+10);setQuizCorrect(v=>v+1);setQuizBestStreak(best=>Math.max(best,quizStreak+1));setQuizStreak(v=>v+1);setXp(v=>v+10);}else{setQuizStreak(0);}}} style={{minHeight:53,paddingHorizontal:12,borderRadius:16,backgroundColor:bg,borderWidth:1,borderColor:border,flexDirection:'row',alignItems:'center',gap:11}}>
                <View style={{width:29,height:29,borderRadius:11,backgroundColor:answer!==null&&isCorrect?'#CBE8D6':c.soft,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:10,fontWeight:'900',color:answer!==null&&isCorrect?'#286744':c.accent}}>{String.fromCharCode(65+i)}</Text></View>
                <Text style={{fontSize:11,fontWeight:'800',color:ink,flex:1}}>{option}</Text>
                {answer!==null&&isCorrect&&<Ionicons name="checkmark-circle" size={19} color="#32845A"/>}
                {answer!==null&&selected&&!isCorrect&&<Ionicons name="close-circle" size={19} color="#B65364"/>}
              </MotionTouchable>;
            })}
          </View>
          {answer!==null&&<View style={{padding:13,borderRadius:16,backgroundColor:correct?'#E8F5ED':'#F9ECEE',marginTop:12}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name={correct?'checkmark-circle':'information-circle'} size={17} color={correct?'#32845A':'#A54C5B'}/><Text style={{fontSize:10,fontWeight:'900',color:correct?'#286744':'#A13F50'}}>{correct?'Верно! +10 XP':'Разберём ответ'}</Text></View>
            <Text style={{fontSize:10,lineHeight:16,color:'#5E5360',marginTop:5}}>{currentQuestion.hint}</Text>
          </View>}
        </View>
      </Animated.View>
      {answer!==null&&<MotionTouchable onPress={nextQuestion} style={{minHeight:52,borderRadius:18,backgroundColor:c.accent,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,marginTop:13}}>
        <Text style={{fontSize:11,fontWeight:'900',color:'#FFFFFF'}}>{questionIndex===questions.length-1?'Посмотреть результат':'Следующий вопрос'}</Text><Ionicons name="arrow-forward" size={16} color="#FFFFFF"/>
      </MotionTouchable>}
    </>;
  };

  const diary=()=>{
    const searched=notes.filter(n=>n.text.toLowerCase().includes(noteSearch.trim().toLowerCase()));
    const visibleNotes=searched.filter(n=>diaryFilter==='Все'||(diaryFilter==='Короткие'?n.text.trim().length<180:n.text.trim().length>=180));
    const totalWords=notes.reduce((sum,n)=>sum+n.text.trim().split(/\s+/).filter(Boolean).length,0);
    const wordCount=noteDraft.trim()?noteDraft.trim().split(/\s+/).filter(Boolean).length:0;
    const prompts=['Что сегодня получилось?','Какая мысль не выходит из головы?','Что хочу сделать завтра?'];
    const removeNote=(id:string)=>Alert.alert('Удалить запись?','Эта запись будет удалена из дневника.',[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>setNotes(items=>items.filter(x=>x.id!==id))}]);
    const filters:('Все'|'Короткие'|'Развёрнутые')[]=['Все','Короткие','Развёрнутые'];
    return <>
      {title('Дневник','Личное пространство для идей, наблюдений и небольших побед.')}
      <View style={{backgroundColor:c.ink,padding:20,borderRadius:18,marginBottom:16,overflow:'hidden'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.8,color:'#C7B9FF'}}>ТВОЁ ПРОСТРАНСТВО</Text>
          <Ionicons name="journal-outline" size={23} color="#C7B9FF"/>
        </View>
        <Text style={{fontSize:25,fontWeight:'900',letterSpacing:-.8,lineHeight:30,color:'#FFFFFF',marginTop:17}}>Мысли обретают форму, когда ты их записываешь.</Text>
        <View style={{flexDirection:'row',gap:22,marginTop:21}}>
          <View><Text style={{fontSize:22,fontWeight:'900',color:'#FFFFFF'}}>{notes.length}</Text><Text style={{fontSize:9,fontWeight:'700',color:'rgba(255,255,255,.62)',marginTop:3}}>ЗАПИСЕЙ</Text></View>
          <View><Text style={{fontSize:22,fontWeight:'900',color:'#FFFFFF'}}>{totalWords}</Text><Text style={{fontSize:9,fontWeight:'700',color:'rgba(255,255,255,.62)',marginTop:3}}>СЛОВ СОХРАНЕНО</Text></View>
          <View><Text style={{fontSize:22,fontWeight:'900',color:'#FFFFFF'}}>{notes.length?Math.max(...notes.map(n=>n.text.length)):0}</Text><Text style={{fontSize:9,fontWeight:'700',color:'rgba(255,255,255,.62)',marginTop:3}}>СИМВОЛОВ В МАКС.</Text></View>
        </View>
      </View>
      <View style={{marginBottom:17}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
          <Text style={text({fontSize:16,fontWeight:'900'})}>С чего начать?</Text>
          {label('ИДЕИ ДЛЯ ЗАПИСИ')}
        </View>
        <View style={{gap:8}}>
          {prompts.map((prompt,i)=><MotionTouchable key={prompt} onPress={()=>setNoteDraft(v=>v.trim()?v+'\\n\\n'+prompt+'\\n':prompt+'\\n')} style={{flexDirection:'row',alignItems:'center',padding:12,backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:15,gap:11}}>
            <View style={{width:29,height:29,alignItems:'center',justifyContent:'center',backgroundColor:c.soft,borderRadius:15}}><Ionicons name={i===0?'sunny-outline':i===1?'bulb-outline':'calendar-outline'} size={16} color={c.accent}/></View>
            <Text style={[text({fontSize:11,fontWeight:'700'}),{flex:1}]}>{prompt}</Text>
            <Ionicons name="arrow-forward" size={15} color={c.muted}/>
          </MotionTouchable>)}
        </View>
      </View>
      <View style={{backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:17,padding:15,marginBottom:19}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View><Text style={text({fontSize:16,fontWeight:'900'})}>Новая запись</Text><Text style={muted({fontSize:10,marginTop:4})}>Не нужно подбирать идеальные слова.</Text></View>
          <View style={{width:35,height:35,alignItems:'center',justifyContent:'center',backgroundColor:c.soft,borderRadius:16}}><Ionicons name="create-outline" size={19} color={c.accent}/></View>
        </View>
        <TextInput value={noteDraft} onChangeText={setNoteDraft} multiline maxLength={1200} placeholder="Запиши мысль, план или событие..." placeholderTextColor={c.muted} textAlignVertical="top" style={{minHeight:142,marginTop:14,padding:13,borderWidth:1,borderColor:c.line,borderRadius:15,color:c.ink,backgroundColor:c.bg,fontSize:13,lineHeight:21}}/>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:9}}>
          <Text style={muted({fontSize:9})}>{wordCount} слов</Text>
          <Text style={muted({fontSize:9,fontWeight:'700'})}>{noteDraft.length}/1200</Text>
        </View>
        <View style={{flexDirection:'row',gap:8,marginTop:13}}>
          <MotionTouchable disabled={!noteDraft.trim()} onPress={saveNote} style={{flex:1,minHeight:46,backgroundColor:c.accent,opacity:noteDraft.trim()?1:.4,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,borderRadius:14}}>
            <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF"/><Text style={{color:'#FFFFFF',fontSize:11,fontWeight:'900'}}>Сохранить запись</Text>
          </MotionTouchable>
          <MotionTouchable onPress={()=>setNoteDraft('')} style={{width:47,minHeight:46,backgroundColor:c.soft,alignItems:'center',justifyContent:'center',borderRadius:14}}><Ionicons name="close-outline" size={20} color={c.accent}/></MotionTouchable>
        </View>
      </View>
      <View style={{marginBottom:11}}>
        <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginBottom:11}}>
          <View><Text style={text({fontSize:19,fontWeight:'900'})}>Архив мыслей</Text><Text style={muted({fontSize:10,marginTop:3})}>{visibleNotes.length} из {notes.length} записей</Text></View>
          <Text style={muted({fontSize:9,fontWeight:'800',letterSpacing:1})}>МОЯ ИСТОРИЯ</Text>
        </View>
        <View style={{flexDirection:'row',gap:7,marginBottom:11}}>
          {filters.map(filter=><MotionTouchable key={filter} onPress={()=>setDiaryFilter(filter)} style={{paddingHorizontal:13,paddingVertical:9,borderRadius:14,backgroundColor:diaryFilter===filter?c.soft:c.card,borderWidth:1,borderColor:diaryFilter===filter?c.accent:c.line}}>
            <Text style={{fontSize:10,fontWeight:'800',color:diaryFilter===filter?c.accent:c.muted}}>{filter}</Text>
          </MotionTouchable>)}
        </View>
        <View style={{height:46,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:12,backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:14}}>
          <Ionicons name="search-outline" size={17} color={c.muted}/>
          <TextInput value={noteSearch} onChangeText={setNoteSearch} placeholder="Поиск по тексту записей..." placeholderTextColor={c.muted} style={{flex:1,color:c.ink,fontSize:11,paddingVertical:7}}/>
          {!!noteSearch&&<MotionTouchable onPress={()=>setNoteSearch('')}><Ionicons name="close-circle" size={17} color={c.muted}/></MotionTouchable>}
        </View>
      </View>
      {visibleNotes.length===0?<View style={{padding:23,alignItems:'center',backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:16,marginBottom:12}}>
        <View style={{width:49,height:49,alignItems:'center',justifyContent:'center',backgroundColor:c.soft,borderRadius:14}}><Ionicons name={notes.length?'search-outline':'book-outline'} size={23} color={c.accent}/></View>
        <Text style={text({fontSize:13,fontWeight:'900',marginTop:12})}>{notes.length?'Ничего не найдено':'Здесь пока тихо'}</Text>
        <Text style={muted({fontSize:10,lineHeight:16,textAlign:'center',marginTop:5})}>{notes.length?'Измени запрос или выбери другой фильтр.':'Первая запись станет началом твоей личной истории.'}</Text>
      </View>:visibleNotes.map((n,index)=><AnimatedReveal key={n.id} delay={Math.min(index*35,180)}>
        <View style={{backgroundColor:c.card,borderWidth:1,borderColor:c.line,borderRadius:16,padding:14,marginBottom:9}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:11}}>
            <View style={{width:28,height:28,alignItems:'center',justifyContent:'center',backgroundColor:c.soft,borderRadius:15}}><Ionicons name="calendar-outline" size={14} color={c.accent}/></View>
            <Text style={[muted({fontSize:10,fontWeight:'800'}),{flex:1}]}>{n.date}</Text>
            <Text style={muted({fontSize:9})}>{n.text.trim().split(/\s+/).filter(Boolean).length} слов</Text>
            <MotionTouchable onPress={()=>Clipboard.setStringAsync(n.text)} style={{padding:5}}><Ionicons name="copy-outline" size={15} color={c.muted}/></MotionTouchable>
            <MotionTouchable onPress={()=>removeNote(n.id)} style={{padding:5}}><Ionicons name="trash-outline" size={15} color={c.muted}/></MotionTouchable>
          </View>
          <Text style={text({fontSize:12,lineHeight:20})}>{n.text}</Text>
        </View>
      </AnimatedReveal>)}
    </>;
  };

  const timer=()=>{
    const elapsed=Math.max(0,session*60-seconds);
    const progress=Math.min(100,Math.round(elapsed/(session*60)*100));
    const presets=[15,25,45,60];
    return <>
      <View style={{paddingTop:7,marginBottom:18}}>
        <Text style={{fontSize:9,fontWeight:'900',letterSpacing:2,color:c.accent}}>FOCUS SPACE / YOUR TIME</Text>
        <Text style={text({fontSize:32,fontWeight:'900',letterSpacing:-1.4,lineHeight:37,marginTop:11})}>Время для себя.</Text>
        <Text style={muted({fontSize:12,lineHeight:19,marginTop:7,maxWidth:290})}>Выбери одну задачу и удели ей немного спокойного внимания.</Text>
      </View>

      <LinearGradient colors={theme==='dark'?['#39334E','#242135']:['#7565D5','#4D428F']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:19,borderRadius:29,marginBottom:16,overflow:'hidden'}}>
        <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
          <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:16,backgroundColor:'rgba(255,255,255,.15)'}}>
            <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:'#F1EDFF'}}>СЕССИЯ ФОКУСА</Text>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:10,paddingVertical:7,borderRadius:15,backgroundColor:'rgba(255,255,255,.12)'}}>
            <View style={{width:6,height:6,borderRadius:3,backgroundColor:running?'#8FE0B7':'#D8D0F5'}}/>
            <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.8,color:'#F5F2FF'}}>{running?'ИДЁТ':'ГОТОВ'}</Text>
          </View>
        </View>
        <View style={{alignItems:'center',paddingTop:22,paddingBottom:17}}>
          <View style={{width:222,height:222,borderRadius:111,borderWidth:1,borderColor:'rgba(255,255,255,.22)',backgroundColor:'rgba(255,255,255,.07)',alignItems:'center',justifyContent:'center'}}>
            <View style={{width:196,height:196,borderRadius:98,borderWidth:7,borderColor:'rgba(255,255,255,.16)',alignItems:'center',justifyContent:'center'}}>
              <Animated.View style={{alignItems:'center',transform:[{scale:timerPulse}]}}>
                <Text style={{fontSize:49,fontWeight:'900',letterSpacing:-2.5,fontVariant:['tabular-nums'],color:'#FFFFFF'}}>{clock}</Text>
                <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1.5,color:'#E4DFFF',marginTop:5}}>ОСТАЛОСЬ</Text>
              </Animated.View>
            </View>
          </View>
          <Text style={{fontSize:10,color:'#E8E2FF',marginTop:14}}>{focusTask.trim()?focusTask.trim():'Твоя задача — твой фокус'}</Text>
        </View>
        <View style={{height:6,borderRadius:8,backgroundColor:'rgba(255,255,255,.2)',overflow:'hidden'}}>
          <View style={{height:6,width:(progress+'%') as `${number}%`,borderRadius:8,backgroundColor:'#FFFFFF'}}/>
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:8}}>
          <Text style={{fontSize:9,fontWeight:'800',color:'#E8E2FF'}}>ПРОГРЕСС</Text>
          <Text style={{fontSize:9,fontWeight:'900',color:'#FFFFFF'}}>{progress}%</Text>
        </View>
        <View style={{flexDirection:'row',gap:9,marginTop:18}}>
          <MotionTouchable onPress={()=>setRunning(v=>{if(!v)focusCompletionHandled.current=false;return !v;})} activeOpacity={.85} style={{flex:1,minHeight:51,borderRadius:18,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8}}>
            <Ionicons name={running?'pause':'play'} size={17} color="#51438F"/>
            <Text style={{fontSize:11,fontWeight:'900',color:'#51438F'}}>{running?'Пауза':'Начать фокус'}</Text>
          </MotionTouchable>
          <MotionTouchable onPress={()=>{setRunning(false);setSeconds(session*60);focusCompletionHandled.current=false;}} style={{width:53,minHeight:51,borderRadius:18,backgroundColor:'rgba(255,255,255,.16)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.2)'}}>
            <Ionicons name="refresh-outline" size={19} color="#FFFFFF"/>
          </MotionTouchable>
        </View>
      </LinearGradient>

      <View style={{padding:16,borderRadius:23,backgroundColor:c.card,borderWidth:1,borderColor:c.line,marginBottom:15}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:11,marginBottom:12}}>
          <View style={{width:39,height:39,borderRadius:15,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name="flag-outline" size={18} color={c.accent}/></View>
          <View style={{flex:1}}><Text style={text({fontSize:13,fontWeight:'900'})}>Твоя задача</Text><Text style={muted({fontSize:9,marginTop:3})}>Одна цель на эту сессию</Text></View>
        </View>
        <TextInput value={focusTask} onChangeText={setFocusTask} placeholder="Например: повторить две темы" placeholderTextColor={c.muted} maxLength={70} style={{minHeight:47,paddingHorizontal:14,borderRadius:16,backgroundColor:c.soft,borderWidth:1,borderColor:c.line,color:c.ink,fontSize:11}}/>
      </View>

      <View style={{marginBottom:16}}>
        <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginBottom:10}}>
          <View><Text style={text({fontSize:17,fontWeight:'900'})}>Длительность</Text><Text style={muted({fontSize:10,marginTop:3})}>Подстрой под свой ритм</Text></View>
          <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1,color:c.muted}}>МИНУТЫ</Text>
        </View>
        <View style={{flexDirection:'row',gap:8}}>
          {presets.map(n=><MotionTouchable key={n} onPress={()=>{setSession(n);setSeconds(n*60);setRunning(false);focusCompletionHandled.current=false;}} style={{flex:1,minHeight:61,borderRadius:18,backgroundColor:session===n?c.accent:c.card,borderWidth:1,borderColor:session===n?c.accent:c.line,alignItems:'center',justifyContent:'center'}}>
            <Text style={{fontSize:18,fontWeight:'900',color:session===n?'#FFFFFF':c.ink}}>{n}</Text>
            <Text style={{fontSize:8,fontWeight:'900',letterSpacing:1,color:session===n?'#EDE8FF':c.muted,marginTop:2}}>МИН</Text>
          </MotionTouchable>)}
        </View>
      </View>

      <View style={{flexDirection:'row',gap:9,marginBottom:15}}>
        {[{v:String(focusSessions),name:'СЕССИИ',desc:'завершено',icon:'checkmark-circle-outline' as const},{v:String(focusMinutes),name:'МИНУТЫ',desc:'в фокусе',icon:'time-outline' as const},{v:String(xp),name:'ОПЫТ',desc:'всего XP',icon:'flash-outline' as const}].map(item=><View key={item.name} style={{flex:1,minHeight:101,padding:12,borderRadius:18,backgroundColor:c.card,borderWidth:1,borderColor:c.line}}>
          <Ionicons name={item.icon} size={16} color={c.accent}/>
          <Text style={text({fontSize:21,fontWeight:'900',marginTop:9})}>{item.v}</Text>
          <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.8,color:c.muted,marginTop:3}}>{item.name}</Text>
          <Text style={muted({fontSize:9,marginTop:2})}>{item.desc}</Text>
        </View>)}
      </View>

      <View style={{padding:15,borderRadius:21,backgroundColor:c.soft,flexDirection:'row',alignItems:'flex-start',gap:11}}>
        <View style={{width:34,height:34,borderRadius:13,backgroundColor:c.card,alignItems:'center',justifyContent:'center'}}><Ionicons name="leaf-outline" size={18} color={c.accent}/></View>
        <View style={{flex:1}}><Text style={text({fontSize:11,fontWeight:'900'})}>Небольшая пауза — тоже часть пути</Text><Text style={muted({fontSize:10,lineHeight:16,marginTop:4})}>Перед началом подготовь материалы и оставь рядом только то, что нужно для выбранной задачи.</Text></View>
      </View>
    </>;
  };

  const achievements=()=>{
    const items=[
      {icon:'checkmark-circle-outline',name:'Первый шаг',detail:'Выполни первое задание',unlocked:done>=1},
      {icon:'book-outline',name:'Карта знаний',detail:'Заверши 5 учебных тем',unlocked:completedTopics.length>=5},
      {icon:'sparkles-outline',name:'Любознательность',detail:'Дай первый верный ответ',unlocked:quizCorrect>=1},
      {icon:'trophy-outline',name:'Знаток',detail:'Дай 10 верных ответов',unlocked:quizCorrect>=10},
      {icon:'journal-outline',name:'Своя история',detail:'Создай первую запись',unlocked:notes.length>=1},
      {icon:'timer-outline',name:'Первый фокус',detail:'Заверши сессию концентрации',unlocked:focusSessions>=1},
      {icon:'time-outline',name:'Ритм учёбы',detail:'Заверши 5 сессий фокуса',unlocked:focusSessions>=5},
      {icon:'flash-outline',name:'Сто XP',detail:'Набери 100 очков опыта',unlocked:xp>=100}
    ];
    const unlocked=items.filter(item=>item.unlocked).length;
    const progress=Math.round(unlocked/items.length*100);
    const nextXp=100-(xp%100);
    return <>
      {title('Достижения','Каждый небольшой шаг становится частью твоего большого пути.')}
      <LinearGradient colors={theme==='dark'?['#39334E','#252238']:['#7665D9','#5143A9']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:20,borderRadius:26,marginBottom:21}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:16,backgroundColor:'rgba(255,255,255,0.16)'}}>
            <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#F5F1FF'}}>ТВОЙ УРОВЕНЬ</Text>
          </View>
          <Ionicons name="trophy-outline" size={23} color="#E7DEFF"/>
        </View>
        <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginTop:20}}>
          <View>
            <Text style={{fontSize:43,lineHeight:48,fontWeight:'900',letterSpacing:-2,color:'#FFFFFF'}}>{Math.floor(xp/100)+1}</Text>
            <Text style={{fontSize:10,fontWeight:'700',color:'#E4DDF9',marginTop:3}}>УРОВЕНЬ УЧЕНИКА</Text>
          </View>
          <View style={{alignItems:'flex-end'}}>
            <Text style={{fontSize:25,fontWeight:'900',color:'#FFFFFF'}}>{xp} XP</Text>
            <Text style={{fontSize:9,fontWeight:'800',color:'#E4DDF9',marginTop:3}}>ЕЩЁ {nextXp} XP ДО СЛЕДУЮЩЕГО</Text>
          </View>
        </View>
        <View style={{height:7,borderRadius:8,backgroundColor:'rgba(255,255,255,0.2)',overflow:'hidden',marginTop:17}}>
          <View style={{height:7,width:(xp%100+'%') as `${number}%`,borderRadius:8,backgroundColor:'#FFFFFF'}}/>
        </View>
      </LinearGradient>

      <View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'space-between',marginBottom:12}}>
        <View>
          <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Коллекция наград</Text>
          <Text style={muted({fontSize:10,marginTop:3})}>Открыто {unlocked} из {items.length}</Text>
        </View>
        <Text style={{fontSize:23,fontWeight:'900',color:c.accent}}>{progress}%</Text>
      </View>
      <View style={{height:7,borderRadius:8,backgroundColor:c.line,overflow:'hidden',marginBottom:17}}>
        <View style={{height:7,width:(progress+'%') as `${number}%`,borderRadius:8,backgroundColor:c.accent}}/>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:10}}>
        {items.map((item,index)=><AnimatedReveal key={item.name} delay={index*35}>
          <View style={{width:'48.5%',minHeight:145,padding:14,borderRadius:21,backgroundColor:c.card,borderWidth:1,borderColor:item.unlocked?c.accent:c.line,opacity:item.unlocked?1:0.78}}>
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
              <View style={{width:42,height:42,borderRadius:15,backgroundColor:item.unlocked?c.soft:c.bg,alignItems:'center',justifyContent:'center'}}>
                <Ionicons name={item.icon as any} size={21} color={item.unlocked?c.accent:c.muted}/>
              </View>
              <Ionicons name={item.unlocked?'checkmark-circle':'lock-closed-outline'} size={17} color={item.unlocked?c.accent:c.muted}/>
            </View>
            <Text style={text({fontSize:12,fontWeight:'900',marginTop:14})}>{item.name}</Text>
            <Text style={muted({fontSize:9,lineHeight:14,marginTop:4})}>{item.detail}</Text>
            <Text style={{fontSize:8,fontWeight:'900',letterSpacing:.7,color:item.unlocked?c.accent:c.muted,marginTop:9}}>{item.unlocked?'ПОЛУЧЕНО':'ЕЩЁ ВПЕРЕДИ'}</Text>
          </View>
        </AnimatedReveal>)}
      </View>
      <View style={{padding:15,borderRadius:20,backgroundColor:c.soft,marginTop:19,flexDirection:'row',alignItems:'center',gap:12}}>
        <Ionicons name="sparkles-outline" size={21} color={c.accent}/>
        <Text style={muted({fontSize:10,lineHeight:16,flex:1})}>Награды открываются автоматически, когда ты учишься, записываешь мысли и завершаешь фокус-сессии.</Text>
      </View>
    </>;
  };

  const settings=()=> <>{title('Настройки','Настрой пространство под свой ритм и привычки.')}
    <LinearGradient colors={theme==='dark'?['#39334E','#252238']:['#7665D9','#5143A9']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:19,borderRadius:25,marginBottom:22}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:13}}>
        <View style={{width:49,height:49,borderRadius:18,backgroundColor:'rgba(255,255,255,.16)',alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="options-outline" size={23} color="#FFFFFF"/>
        </View>
        <View style={{flex:1}}>
          <Text style={{fontSize:16,fontWeight:'900',color:'#FFFFFF'}}>Твоя среда обучения</Text>
          <Text style={{fontSize:10,color:'#E5DFFF',marginTop:4}}>Study with Love · версия {Constants.expoConfig?.version||'1.0.39'}</Text>
        </View>
      </View>
      <View style={{height:1,backgroundColor:'rgba(255,255,255,.18)',marginVertical:16}}/>
      <Text style={{fontSize:10,lineHeight:16,color:'#F0ECFF'}}>{updateStatus}</Text>
      <MotionTouchable disabled={updating} onPress={checkAndInstallUpdate} style={{marginTop:13,minHeight:43,paddingHorizontal:16,backgroundColor:'#FFFFFF',alignSelf:'flex-start',borderRadius:22,flexDirection:'row',alignItems:'center',gap:8,opacity:updating?0.6:1}}>
        <Ionicons name={updating?'time-outline':'download-outline'} size={16} color="#5143A9"/>
        <Text style={{fontSize:11,fontWeight:'900',color:'#5143A9'}}>{updating?'Проверяем…':'Проверить обновления'}</Text>
      </MotionTouchable>
    </LinearGradient>

    <View style={{marginBottom:23}}>
      <View style={{marginBottom:11}}>
        <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Внешний вид</Text>
        <Text style={muted({fontSize:10,marginTop:4})}>Выбери цветовую атмосферу приложения</Text>
      </View>
      <View style={{gap:9}}>
        {([{id:'lavender',name:'Лавандовая',desc:'Светлая и спокойная',col:'#8068D8',bg:'#F1EFE8'},{id:'dark',name:'Тёмная',desc:'Для вечерних занятий',col:'#B6A8FF',bg:'#242132'},{id:'gold',name:'Золотая',desc:'Тёплая нейтральная палитра',col:'#B58B45',bg:'#F3EFE5'},{id:'rose',name:'Розовая',desc:'Мягкие розовые акценты',col:'#C17BA4',bg:'#FCF5F8'}] as const).map(t=><MotionTouchable key={t.id} onPress={()=>setTheme(t.id)} style={{minHeight:67,paddingHorizontal:13,paddingVertical:10,borderRadius:19,backgroundColor:c.card,borderWidth:1.5,borderColor:theme===t.id?c.accent:c.line,flexDirection:'row',alignItems:'center',gap:12}}>
          <View style={{width:42,height:42,borderRadius:16,backgroundColor:t.bg,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:c.line}}>
            <View style={{width:21,height:21,borderRadius:12,backgroundColor:t.col}}/>
          </View>
          <View style={{flex:1}}>
            <Text style={text({fontSize:12,fontWeight:'900'})}>{t.name}</Text>
            <Text style={muted({fontSize:10,marginTop:3})}>{t.desc}</Text>
          </View>
          <View style={{width:23,height:23,borderRadius:12,borderWidth:1.5,borderColor:theme===t.id?c.accent:c.muted,alignItems:'center',justifyContent:'center'}}>
            {theme===t.id&&<View style={{width:11,height:11,borderRadius:6,backgroundColor:c.accent}}/>}
          </View>
        </MotionTouchable>)}
      </View>
    </View>

    <View style={{marginBottom:23}}>
      <View style={{marginBottom:10}}>
        <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Предпочтения</Text>
        <Text style={muted({fontSize:10,marginTop:4})}>Управляй уведомлениями и звуком</Text>
      </View>
      {[{name:'Уведомления',desc:'Напоминания о занятиях',icon:'notifications-outline' as const,value:notifications,toggle:()=>setNotifications(v=>!v)},{name:'Звуковые эффекты',desc:'Звуковое сопровождение приложения',icon:'volume-high-outline' as const,value:sound,toggle:()=>setSound(v=>!v)}].map(item=><MotionTouchable key={item.name} onPress={item.toggle} style={{minHeight:72,paddingHorizontal:13,borderRadius:19,backgroundColor:c.card,borderWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:12,marginBottom:8}}>
        <View style={{width:40,height:40,borderRadius:15,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}>
          <Ionicons name={item.icon} size={19} color={c.accent}/>
        </View>
        <View style={{flex:1}}>
          <Text style={text({fontSize:12,fontWeight:'900'})}>{item.name}</Text>
          <Text style={muted({fontSize:9,marginTop:3})}>{item.desc}</Text>
        </View>
        <View style={{width:43,height:25,borderRadius:15,padding:3,backgroundColor:item.value?c.accent:c.line,justifyContent:item.value?'flex-end':'flex-start'}}>
          <View style={{width:19,height:19,borderRadius:10,backgroundColor:'#FFFFFF'}}/>
        </View>
      </MotionTouchable>)}
    </View>

    <View style={{marginBottom:18}}>
      <View style={{marginBottom:10}}>
        <Text style={text({fontSize:19,fontWeight:'900',letterSpacing:-.6})}>Разделы приложения</Text>
        <Text style={muted({fontSize:10,marginTop:4})}>Быстрый переход к дополнительным возможностям</Text>
      </View>
      {[{name:'Достижения и прогресс',desc:'Твои награды и уровень',icon:'trophy-outline' as const,go:()=>setTab('achievements')},{name:'Атмосфера для занятий',desc:'Звуки для спокойной учёбы',icon:'leaf-outline' as const,go:()=>setTab('atmosphere')},{name:'Дата экзамена',desc:'Планирование подготовки',icon:'calendar-outline' as const,go:()=>setTab('exam')}].map(item=><MotionTouchable key={item.name} onPress={item.go} style={{minHeight:65,paddingHorizontal:13,borderRadius:18,backgroundColor:c.card,borderWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',gap:11,marginBottom:8}}>
        <View style={{width:39,height:39,borderRadius:15,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}>
          <Ionicons name={item.icon} size={18} color={c.accent}/>
        </View>
        <View style={{flex:1}}>
          <Text style={text({fontSize:11,fontWeight:'900'})}>{item.name}</Text>
          <Text style={muted({fontSize:9,marginTop:3})}>{item.desc}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={c.muted}/>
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
    const milestones=[{n:'30 дней',ok:remaining!==null&&remaining<=30&&remaining>=0},{n:'7 дней',ok:remaining!==null&&remaining<=7&&remaining>=0},{n:'Завтра',ok:remaining===1},{n:'Сегодня',ok:remaining===0}];
    return <>
      {title('Подготовка к экзамену','Держи дату перед глазами и двигайся к ней небольшими шагами.')}
      <LinearGradient colors={theme==='dark'?['#39334E','#252238']:['#7665D9','#5143A9']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:20,borderRadius:27,marginBottom:20,overflow:'hidden'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:15,backgroundColor:'rgba(255,255,255,.16)'}}>
            <Text style={{fontSize:9,fontWeight:'900',letterSpacing:1,color:'#F3EFFF'}}>ОБРАТНЫЙ ОТСЧЁТ</Text>
          </View>
          <Ionicons name="calendar-outline" size={22} color="#E8E1FF"/>
        </View>
        <View style={{alignItems:'center',paddingVertical:24}}>
          <Text style={{fontSize:67,lineHeight:73,fontWeight:'900',letterSpacing:-3,color:'#FFFFFF'}}>{remaining===null?'—':Math.max(0,remaining)}</Text>
          <Text style={{fontSize:11,fontWeight:'900',letterSpacing:1.5,color:'#E8E1FF',marginTop:5}}>{remaining===null?'ДНЕЙ ДО ЭКЗАМЕНА':remaining<0?'ДАТА УЖЕ ПРОШЛА':remaining===0?'ЭКЗАМЕН СЕГОДНЯ':remaining===1?'ДЕНЬ ДО ЭКЗАМЕНА':'ДНЕЙ ДО ЭКЗАМЕНА'}</Text>
          <Text style={{fontSize:11,color:'#F0ECFF',marginTop:12}}>{dateLabel}</Text>
        </View>
        <View style={{height:1,backgroundColor:'rgba(255,255,255,.18)',marginBottom:13}}/>
        <Text style={{fontSize:10,lineHeight:16,color:'#F0ECFF'}}>{remaining===null?'Укажи дату экзамена, чтобы включить обратный отсчёт.':remaining<0?'Эта дата уже прошла. Можно установить новую дату.':remaining===0?'Сегодня твой день. Сосредоточься на главном.':remaining<=7?'Осталась последняя неделя. Повторяй главное и береги силы.':'У тебя есть время подготовиться без спешки. Раздели материал на небольшие темы.'}</Text>
      </LinearGradient>
      <View style={{padding:17,borderRadius:22,backgroundColor:c.card,borderWidth:1,borderColor:c.line,marginBottom:17}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:11,marginBottom:13}}>
          <View style={{width:40,height:40,borderRadius:15,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name="calendar-clear-outline" size={19} color={c.accent}/></View>
          <View style={{flex:1}}><Text style={text({fontSize:13,fontWeight:'900'})}>Дата экзамена</Text><Text style={muted({fontSize:9,marginTop:3})}>День, месяц и год</Text></View>
        </View>
        <TextInput value={examDate} onChangeText={setExamDate} placeholder="ДД.ММ.ГГГГ" placeholderTextColor={c.muted} keyboardType="numbers-and-punctuation" maxLength={10} style={{backgroundColor:c.soft,borderRadius:17,paddingHorizontal:15,paddingVertical:14,color:c.ink,fontSize:16,fontWeight:'800',letterSpacing:1.4,borderWidth:1,borderColor:c.line}}/>
        {examDate.length>0&&!parsed&&<Text style={{color:'#C45D70',fontSize:10,marginTop:8}}>Проверь дату. Например: 15.06.2027.</Text>}
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:12}}>
          <Text style={muted({fontSize:9,flex:1,lineHeight:14})}>Дата автоматически сохраняется на устройстве.</Text>
          <MotionTouchable onPress={()=>setExamDate('')} style={{paddingHorizontal:13,paddingVertical:8,borderRadius:15,backgroundColor:c.soft}}><Text style={{fontSize:10,fontWeight:'900',color:c.accent}}>Очистить</Text></MotionTouchable>
        </View>
      </View>
      <View style={{marginBottom:12}}><Text style={text({fontSize:18,fontWeight:'900',letterSpacing:-.5})}>Ближайшие ориентиры</Text><Text style={muted({fontSize:10,marginTop:4})}>Этапы обратного отсчёта</Text></View>
      <View style={{gap:8,marginBottom:18}}>
        {milestones.map(item=><View key={item.n} style={{minHeight:53,paddingHorizontal:13,borderRadius:17,backgroundColor:c.card,borderWidth:1,borderColor:item.ok?c.accent:c.line,flexDirection:'row',alignItems:'center',gap:11}}>
          <View style={{width:29,height:29,borderRadius:11,backgroundColor:item.ok?c.soft:c.bg,alignItems:'center',justifyContent:'center'}}><Ionicons name={item.ok?'checkmark':'ellipse-outline'} size={15} color={item.ok?c.accent:c.muted}/></View>
          <Text style={text({fontSize:11,fontWeight:'800',flex:1})}>{item.n}</Text>
          <Text style={{fontSize:9,fontWeight:'900',color:item.ok?c.accent:c.muted}}>{item.ok?'НАСТУПИЛО':'ВПЕРЕДИ'}</Text>
        </View>)}
      </View>
      <View style={{padding:15,borderRadius:20,backgroundColor:c.soft,flexDirection:'row',alignItems:'flex-start',gap:11}}>
        <Ionicons name="bulb-outline" size={19} color={c.accent}/>
        <Text style={muted({fontSize:10,lineHeight:16,flex:1})}>Выбери одну тему для повторения на сегодня. Регулярные короткие занятия помогают распределить нагрузку.</Text>
      </View>
    </>;
  };

  const current=tab==='home'?home():tab==='lessons'?lessons():tab==='quiz'?quiz():tab==='diary'?diary():tab==='timer'?timer():tab==='settings'?settings():tab==='atmosphere'?atmosphere():tab==='exam'?exam():achievements();

  return <SafeAreaView style={[styles.safe,{backgroundColor:c.bg}]}><StatusBar barStyle={theme==='dark'?'light-content':'dark-content'} backgroundColor={c.bg}/><Animated.View style={{flex:1,opacity:screenFade,transform:[{translateY:screenOffset}]}}><ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{current}</ScrollView></Animated.View><View style={styles.navOuter}><BlurView intensity={theme==='dark'?34:38} tint={theme==='dark'?'dark':'default'} experimentalBlurMethod="dimezisBlurView" style={[styles.nav,{borderColor:theme==='dark'?'rgba(190,176,230,.20)':'rgba(128,104,216,.18)',backgroundColor:theme==='dark'?'rgba(35,31,51,.48)':'rgba(255,255,255,.34)'}]}>{nav.map(t=><MotionTouchable key={t.id} onPress={()=>setTab(t.id)} activeOpacity={.75} style={styles.navItem}><View style={[styles.navIcon,{backgroundColor:tab===t.id?(theme==='dark'?'rgba(169,147,255,.2)':'rgba(128,104,216,.13)'):'transparent'}]}><Ionicons name={t.icon} size={22} color={tab===t.id?c.accent:(theme==='dark'?'rgba(220,214,239,.62)':'rgba(83,75,110,.55)')}/>{tab===t.id&&<View style={[styles.navDot,{backgroundColor:c.accent}]}/>}</View></MotionTouchable>)}</BlurView></View></SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1},topbar:{paddingHorizontal:21,paddingTop:10,paddingBottom:13,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},gear:{width:42,height:42,borderRadius:15,alignItems:'center',justifyContent:'center'},scroll:{paddingHorizontal:19,paddingBottom:112},text:{},muted:{},card:{borderRadius:17,borderWidth:0,padding:18},hero:{borderRadius:27,padding:22,minHeight:202,flexDirection:'row',alignItems:'center',overflow:'hidden',marginBottom:25,elevation:5,shadowColor:'#7560C5',shadowOpacity:.2,shadowRadius:18,shadowOffset:{width:0,height:9}},heroTitle:{fontSize:32,lineHeight:36,fontWeight:'900',color:'#fff',letterSpacing:-1.15,marginTop:13},heroSub:{fontSize:11,lineHeight:17,color:'#F0EBFF',marginTop:9,maxWidth:205},heroArt:{width:82,height:82,borderRadius:28,backgroundColor:'rgba(255,255,255,.18)',alignItems:'center',justifyContent:'center',transform:[{rotate:'-8deg'}],borderWidth:1,borderColor:'rgba(255,255,255,.24)'},heroOrb:{position:'absolute',width:16,height:16,borderRadius:15,backgroundColor:'#F8DDF5',right:-7,bottom:1},rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:13},stats:{flexDirection:'row',gap:7,marginBottom:15},stat:{flex:1,minHeight:76,borderRadius:17,borderWidth:1,paddingHorizontal:8,paddingVertical:9,flexDirection:'row',alignItems:'center',gap:7},statIcon:{width:29,height:29,borderRadius:17,alignItems:'center',justifyContent:'center'},dailyPlan:{borderWidth:1,borderRadius:21,padding:16,marginBottom:24},planCount:{minWidth:46,height:38,borderRadius:18,alignItems:'center',justifyContent:'center',paddingHorizontal:8},grid:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:12},tile:{width:'48%',minHeight:104,borderRadius:20,borderWidth:1,padding:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},tileIcon:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},achievementBanner:{borderRadius:18,padding:15,flexDirection:'row',alignItems:'center',marginTop:7},primary:{width:'100%',minHeight:49,borderRadius:16,overflow:'hidden',marginTop:14},primaryGradient:{minHeight:49,borderRadius:16,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8},primaryText:{color:'#fff',fontSize:12,fontWeight:'800'},track:{height:7,borderRadius:15,overflow:'hidden',marginTop:13},fill:{height:7,borderRadius:15},task:{minHeight:59,borderRadius:16,borderWidth:1,paddingHorizontal:14,marginBottom:9,flexDirection:'row',alignItems:'center',gap:12},checkbox:{width:22,height:22,borderRadius:15,borderWidth:1.5,alignItems:'center',justifyContent:'center'},row:{flexDirection:'row',gap:8,marginBottom:13},pill:{minHeight:39,borderWidth:1,borderRadius:16,alignItems:'center',justifyContent:'center',paddingHorizontal:8},answer:{minHeight:54,borderWidth:1,borderRadius:16,marginTop:9,paddingHorizontal:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},answerLetter:{width:27,height:27,borderRadius:16,alignItems:'center',justifyContent:'center'},quizScore:{borderRadius:16,padding:15,flexDirection:'row',alignItems:'center',marginBottom:17},scoreDivider:{width:1,height:38,backgroundColor:'rgba(120,105,150,.2)',marginHorizontal:20},quizFeedback:{borderRadius:14,padding:12,marginTop:13,flexDirection:'row',alignItems:'center',gap:10},tip:{padding:16,borderRadius:17,flexDirection:'row',alignItems:'center',gap:12},timerRing:{width:220,height:220,borderRadius:110,borderWidth:10,alignItems:'center',justifyContent:'center',marginVertical:12},timerProgress:{position:'absolute',width:220,height:220,borderRadius:110,borderWidth:10,borderLeftColor:'transparent',borderBottomColor:'transparent',transform:[{rotate:'-45deg'}]},badgeCard:{width:'48%',minHeight:142,borderWidth:1,borderRadius:19,alignItems:'center',justifyContent:'center',padding:12},achievementHero:{borderRadius:22,padding:17,flexDirection:'row',alignItems:'center',gap:16,marginBottom:17},achievementProgress:{width:82,height:82,borderRadius:41,backgroundColor:'rgba(255,255,255,.7)',alignItems:'center',justifyContent:'center'},profile:{borderRadius:20,borderWidth:1,padding:14,flexDirection:'row',alignItems:'center',gap:13},themeGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},searchBox:{minHeight:45,borderRadius:14,borderWidth:1,paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:9,marginBottom:13},diarySummary:{borderRadius:21,padding:17,flexDirection:'row',alignItems:'center',marginBottom:17},diarySummaryIcon:{width:58,height:58,borderRadius:20,alignItems:'center',justifyContent:'center'},themeChoice:{width:'48%',borderWidth:1,borderRadius:16,padding:10,position:'relative'},settingRow:{minHeight:57,borderRadius:16,borderWidth:1,paddingHorizontal:14,marginBottom:9,flexDirection:'row',alignItems:'center'},switch:{width:39,height:23,borderRadius:15,padding:3,flexDirection:'row',alignItems:'center'},switchDot:{width:17,height:17,borderRadius:16,backgroundColor:'#fff'},navOuter:{position:'absolute',left:0,right:0,bottom:8,zIndex:30,elevation:30,paddingHorizontal:19,paddingTop:5,paddingBottom:0,backgroundColor:'transparent'},nav:{height:70,borderWidth:1,borderRadius:27,overflow:'hidden',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:7,elevation:12,shadowColor:'#514477',shadowOpacity:.16,shadowRadius:18,shadowOffset:{width:0,height:7}},navDot:{position:'absolute',width:4,height:4,borderRadius:2,bottom:1},navItem:{flex:1,alignItems:'center',justifyContent:'center',height:'100%'},navIcon:{width:51,height:47,borderRadius:25,alignItems:'center',justifyContent:'center'},diaryHeader:{borderRadius:16,padding:19,flexDirection:'row',alignItems:'center',marginBottom:15},diaryHeaderIcon:{width:66,height:66,borderRadius:23,backgroundColor:'rgba(255,255,255,.65)',alignItems:'center',justifyContent:'center'},diaryComposer:{borderRadius:16,borderWidth:1,padding:16},diaryInput:{minHeight:118,borderRadius:17,borderWidth:1,padding:14,fontSize:13,lineHeight:21,marginTop:13},diarySave:{height:46,borderRadius:15,marginTop:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},diaryListHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:11},diaryCount:{width:37,height:37,borderRadius:18,alignItems:'center',justifyContent:'center'},diaryEmpty:{borderWidth:1,borderRadius:21,padding:24,alignItems:'center',marginTop:5},diaryEntry:{borderWidth:1,borderRadius:16,padding:15,marginBottom:10},diaryEntryTop:{flexDirection:'row',alignItems:'center',gap:9,marginBottom:11},diaryDateIcon:{width:29,height:29,borderRadius:17,alignItems:'center',justifyContent:'center'},diaryAction:{width:30,height:30,borderRadius:17,alignItems:'center',justifyContent:'center'}
});