import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { BottomNavigation } from '@med-rescue/ui-components';
import { callEmergencyCivilDefense } from '../../src/services/phoneDialer';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
  hasCprTool?: boolean;
  warnings?: string[];
  steps?: string[];
}

const PRESET_PROMPTS = [
  {
    id: 'cpr',
    title: '🫀 توقف قلب وإنعاش CPR',
    query: 'شخص فاقد الوعي وما بتنفس، كيف أعمل إنعاش قلبي؟',
  },
  {
    id: 'choking',
    title: '🌬️ غصة واختناق مفاجئ',
    query: 'شخص غص بقطعة طعام ومش قادر يتنفس وبيختنق',
  },
  {
    id: 'burns',
    title: '🔥 حروق زيت أو ماء مغلي',
    query: 'حرق بالزيت المغلي في المطبخ، شو الإسعاف الصحيح؟',
  },
  { id: 'bleeding', title: '🩸 نزيف حاد ومستمر', query: 'جرح عميق في الساعد ونزيف حاد لا يتوقف' },
  {
    id: 'stroke',
    title: '⚡ اشتباه سكتة دماغية (FAST)',
    query: 'اعوجاج مفاجئ في الوجه وثقل في اللسان وضعف باليد',
  },
  { id: 'scorpion', title: '🦂 لدغة عقرب أو أفعى', query: 'تعرض شخص للدغة عقرب أصفر في الصحراء' },
];

export default function GeminiFirstAidScreen() {
  const [activeTab, setActiveTab] = useState<'ai' | 'library'>('ai');
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);

  // CPR Metronome inside chat
  const [cprActive, setCprActive] = useState(false);
  const [cprCount, setCprCount] = useState(0);

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cprActive) {
      interval = setInterval(() => {
        setCprCount((prev) => (prev >= 30 ? 1 : prev + 1));
      }, 545);
    }
    return () => clearInterval(interval);
  }, [cprActive]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'مرحباً بك! أنا جيميناي الإسعافي (Gemini First Aid AI) 🤖✨\n\nمساعدك الطبي الذكي المعتمد لتقديم إرشادات الإسعافات الأولية الفورية خطوة بخطوة باللغة العربية.\n\nصِف لي الحالة الطارئة التي تراها أمامك، أو اضغط أحد السيناريوهات الجاهزة أدناه.',
      time: 'الآن',
      warnings: [
        'في الحالات الحرجة المهددة للحياة، اضغط زر 911 فوراً في أعلى الشاشة لإبلاغ الدفاع المدني.',
      ],
    },
  ]);

  const generateAiResponse = (userQuery: string): ChatMessage => {
    const q = userQuery.toLowerCase();
    const time = 'الآن';

    if (
      q.includes('قلب') ||
      q.includes('cpr') ||
      q.includes('إنعاش') ||
      q.includes('وعي') ||
      q.includes('يتنفس')
    ) {
      return {
        id: Date.now().toString(),
        sender: 'ai',
        text: '🚨 استجابة طارئة: اشتباه توقف القلب والتنفس (Cardiac Arrest)\nابدأ فوراً بروتوكول الإنعاش القلبي الرئوي (CPR):',
        time,
        hasCprTool: true,
        steps: [
          '1. تأكد من أمان المكان وتمديد المصاب على ظهره على سطح صلب مستوٍ.',
          '2. اطلب من شخص الاتصال بالدفاع المدني 911 فوراً وإحضار جهاز مزيل الرجفان (AED).',
          '3. ضع كعب إحدى يديك في منتصف صدر المصاب وضع يدك الأخرى فوقها وشبك الأصابع.',
          '4. اضغط بقوة وسرعة بمعدل 100-120 ضغطة بالدقيقة بعمق 5-6 سم.',
          '5. لكل 30 ضغطة، اعطِ نفسين إنقاذيين إن كنت مدرباً، أو استمر بالضغط المتواصل فقط.',
        ],
        warnings: [
          'لا تتوقف عن الضغط حتى وصول الإسعاف أو استعادة المصاب لوعيه وتنفسه الطبيعي.',
          'لا تقم بثني المرفقين أثناء الضغط؛ استخدم وزن الجزء العلوي من جسمك.',
        ],
      };
    }

    if (q.includes('غص') || q.includes('اختناق') || q.includes('بلع') || q.includes('شرق')) {
      return {
        id: Date.now().toString(),
        sender: 'ai',
        text: '🌬️ إسعاف الاختناق والغصة (Choking) — مناورة هيمليك:',
        time,
        steps: [
          '1. إذا كان المصاب يسعل بقوة، شجعه على الاستمرار في السعال ولا تتدخل.',
          '2. إذا عجز عن الكلام أو التنفس: قف خلفه ومل بجذعه للأمام قليلاً.',
          '3. اعطِ 5 ضربات بكعب يدك بين لوحي الكتف بقوة.',
          '4. إن لم يخرج الجسم: لف ذراعيك حول خصره، ضع قبضة يدك فوق سرته، واضغط للداخل وللأعلى 5 ضغطات سريعة.',
          '5. كرر التبادل بين 5 ضربات ظهرية و 5 ضغطات بطنية حتى خروج الجسم.',
        ],
        warnings: [
          'إذا كان المصاب طفلاً رضيعاً: ضعه مقلوباً على ساعدك مع إسناد فكه واعطِ 5 ضربات لطيفة بين لوحي الكتف.',
          'إذا فقد المصاب الوعي: أنزله للأرض وابدأ بالإنعاش القلبي (CPR) فوراً.',
        ],
      };
    }

    if (q.includes('حرق') || q.includes('زيت') || q.includes('ماء') || q.includes('نار')) {
      return {
        id: Date.now().toString(),
        sender: 'ai',
        text: '🔥 بروتوكول إسعاف الحروق الحرارية (Thermal Burns):',
        time,
        steps: [
          '1. برّد الحرق فوراً بماء الصنبور الفاتر الجاري لمدة 15 إلى 20 دقيقة متواصلة.',
          '2. انزع الخواتم، الساعات، والملابس الضيقة من محيط الحرق برفق قبل حدوث الانتفاخ والتورم.',
          '3. غطِّ مكان الحرق بضماد معقم أو غلاف بلاستيكي نظيف غير لاصق دون ضغط.',
          '4. إذا كان الحرق يغطي مساحة أكبر من كف اليد أو بالوجه والمفاصل، توجه فوراً للمستشفى.',
        ],
        warnings: [
          '⛔ لا تضع الثلج نهائياً على الحرق (يسبب تلفاً إضافياً للأنسجة).',
          '⛔ لا تضع معجون الأسنان، الزيت، الزبدة، أو القهوة إطلاقاً.',
          '⛔ لا تقم بفرقعة أو تفريغ أي فقاعات مائية متكونة لأنها تحمي الجلد من التلوث.',
        ],
      };
    }

    if (q.includes('نزيف') || q.includes('دم') || q.includes('جرح') || q.includes('طعن')) {
      return {
        id: Date.now().toString(),
        sender: 'ai',
        text: '🩸 إيقاف النزيف الحاد (Severe Bleeding Control):',
        time,
        steps: [
          '1. اضغط بقوة وثبات مباشر على موضع النزيف باستخدام شاش معقم أو قطعة قماش نظيفة.',
          '2. حافظ على استمرار الضغط دون رفعه لفحص الجرح لمدة 10 دقائق متواصلة.',
          '3. ارفع الطرف المصاب فوق مستوى القلب إن أمكن (ما لم يكن هناك كسر).',
          '4. إذا تشبع الشاش بالدم، ضع شاشاً إضافياً فوقه ولا تنزع الشاش الأول.',
          '5. ثبّت الضمادة برباط ضاغط وتوجه للمستشفى أو اتصل بـ 911 إذا كان الدم يتدفق بغزارة.',
        ],
        warnings: [
          '⛔ إذا كان هناك جسم غريب مغروز بالجرح (كزجاج أو سكين)، لا تنزعه نهائياً! ثبّته بضمادات حوله.',
          '⛔ لا تستخدم التورنيكيت (عصابة ضغط الشرايين) إلا إذا كنت مدرباً معتمداً في حالات النزيف الشرياني الفتاك.',
        ],
      };
    }

    if (
      q.includes('سكتة') ||
      q.includes('جلطة') ||
      q.includes('لسان') ||
      q.includes('وجه') ||
      q.includes('fast')
    ) {
      return {
        id: Date.now().toString(),
        sender: 'ai',
        text: '⚡ اختبار FAST للاشتباه بالسكتة الدماغية (Stroke):',
        time,
        steps: [
          '1. الوجه (Face): اطلب منه أن يبتسم — هل يتدلى أحد جانبي الوجه؟',
          '2. الذراعان (Arms): اطلب منه رفع ذراعيه — هل تسقط إحدى الذراعين لأسفل؟',
          '3. الكلام (Speech): اطلب منه تكرار جملة بسيطة — هل صوته ثقيل أو غير مفهوم؟',
          '4. الوقت (Time): إذا ظهرت أيٌّ من هذه العلامات، كل دقيقة تساوي ملايين الخلايا العصبية! اتصل فوراً بـ 911.',
        ],
        warnings: [
          '⛔ لا تعطِ المصاب أي طعام، ماء، أو دواء (حتى الأسبرين) لأن السكتة قد تكون نزيفية.',
          'اجعل المصاب مستلقياً على أحد جانبيه مع رفع رأسه وكتفيه قليلاً لحماية مجرى التنفس.',
        ],
      };
    }

    if (q.includes('عقرب') || q.includes('أفعى') || q.includes('لدغ') || q.includes('قرص')) {
      return {
        id: Date.now().toString(),
        sender: 'ai',
        text: '🦂 إسعاف لدغات العقارب والأفاعي:',
        time,
        steps: [
          '1. حافظ على هدوء المصاب تماماً واطلب منه تجنب الحركة لمنع سرعة انتشار السم بالدم.',
          '2. اجعل الطرف الملدوغ مستقراً وأسفل من مستوى القلب.',
          '3. انزع أي خواتم أو أساور أو أحذية ضيقة فوراً.',
          '4. اغسل مكان اللدغة بلطف بالماء والصابون وغطه بضماد نظيف.',
          '5. توجه فوراً لأقرب قسم طوارئ حكومي للحصول على المصل المضاد (Antivenom).',
        ],
        warnings: [
          '⛔ لا تقم بشق أو جرح مكان اللدغة بالسكين.',
          '⛔ لا تقم بامتصاص السم بفمك نهائياً.',
          '⛔ لا تضع ثلجاً أو تربط الطرف بحبل يقطع تدفق الدم.',
        ],
      };
    }

    // Generic clinical assessment
    return {
      id: Date.now().toString(),
      sender: 'ai',
      text: `🩺 تقييم جيميناي الإسعافي للحالة: "${userQuery}"`,
      time,
      steps: [
        '1. تأكد من سلامة وأمان المكان أولاً للمسعف والمصاب.',
        '2. افحص استجابة المصاب ودرجة وعيه وتنفسه الطبيعي.',
        '3. ضع المصاب في وضع مريح (وضع الإفاقة إن كان فاقداً للوعي ويتنفس، أو نصف جالس لضيق التنفس).',
        '4. ابقَ بجانبه وراقب العلامات الحيوية كل دقيقتين حتى وصول الكوادر الطبية.',
      ],
      warnings: [
        'إذا ساءت الحالة أو ظهرت صعوبة بالغة في التنفس أو زرقة في الشفاه، اتصل بـ 911 فوراً دون تردد.',
      ],
    };
  };

  const handleSendMessage = (textToSend?: string) => {
    const q = (textToSend || inputText).trim();
    if (!q) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: q,
      time: 'الآن',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    setTimeout(() => {
      const aiReply = generateAiResponse(q);
      setMessages((prev) => [...prev, aiReply]);
      setIsTyping(false);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }, 700);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080D1A" />

      {/* TOP HEADER */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.sparkleBadge}>
            <Text style={{ fontSize: 18 }}>✨</Text>
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.headerTitle}>جيميناي الإسعافي</Text>
              <View style={styles.aiTag}>
                <Text style={styles.aiTagText}>AI MEDICAL</Text>
              </View>
            </View>
            <Text style={styles.headerSub}>مساعد الذكاء الاصطناعي لإنقاذ الأرواح 🇯🇴</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.call911Pill} onPress={callEmergencyCivilDefense}>
          <Text style={styles.call911Text}>🚨 911</Text>
        </TouchableOpacity>
      </View>

      {/* TAB SELECTOR: GEMINI AI vs LIBRARY */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'ai' && styles.tabItemActive]}
          onPress={() => setActiveTab('ai')}
        >
          <Text style={[styles.tabText, activeTab === 'ai' && styles.tabTextActive]}>
            ✨ محادثة جيميناي الطبية
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'library' && styles.tabItemActive]}
          onPress={() => setActiveTab('library')}
        >
          <Text style={[styles.tabText, activeTab === 'library' && styles.tabTextActive]}>
            📚 دليل البروتوكولات السريرية
          </Text>
        </TouchableOpacity>
      </View>

      {/* TAB 1: GEMINI AI CONVERSATION */}
      {activeTab === 'ai' && (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* QUICK PROMPT CHIPS */}
          <View style={styles.presetWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {PRESET_PROMPTS.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.presetChip}
                  onPress={() => handleSendMessage(p.query)}
                >
                  <Text style={styles.presetChipText}>{p.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* CHAT MESSAGES STREAM */}
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={styles.chatScroll}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((m) => {
              const isAi = m.sender === 'ai';
              return (
                <View
                  key={m.id}
                  style={[styles.messageWrap, isAi ? styles.messageWrapAi : styles.messageWrapUser]}
                >
                  {isAi && (
                    <View style={styles.aiAvatar}>
                      <Text style={{ fontSize: 14 }}>✨</Text>
                    </View>
                  )}

                  <View style={[styles.messageBubble, isAi ? styles.aiBubble : styles.userBubble]}>
                    <Text style={[styles.messageText, isAi ? styles.aiText : styles.userText]}>
                      {m.text}
                    </Text>

                    {/* Step by Step instructions if present */}
                    {m.steps && (
                      <View style={styles.stepsBox}>
                        <Text style={styles.stepsHeading}>📋 خطوات الإسعاف الفورية:</Text>
                        {m.steps.map((st, sIdx) => (
                          <Text key={sIdx} style={styles.stepItemText}>
                            {st}
                          </Text>
                        ))}
                      </View>
                    )}

                    {/* Warnings (Do NOTs) */}
                    {m.warnings && (
                      <View style={styles.warningsBox}>
                        <Text style={styles.warningsHeading}>⛔ تنبيهات ومحظورات هامة:</Text>
                        {m.warnings.map((w, wIdx) => (
                          <Text key={wIdx} style={styles.warningItemText}>
                            • {w}
                          </Text>
                        ))}
                      </View>
                    )}

                    {/* Interactive CPR Tool inside chat if mentioned */}
                    {m.hasCprTool && (
                      <View style={styles.cprToolBox}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <View>
                            <Text style={styles.cprToolTitle}>مترونوم الإنعاش الصدري المباشر</Text>
                            <Text style={styles.cprToolSub}>
                              إيقاع 110 ضغطة/دقيقة مع إشارة بصرية
                            </Text>
                          </View>
                          <Text style={styles.cprCountBig}>{cprCount} / 30</Text>
                        </View>

                        <TouchableOpacity
                          style={[styles.cprToggleBtn, cprActive && { backgroundColor: '#F59E0B' }]}
                          onPress={() => setCprActive(!cprActive)}
                        >
                          <Text style={styles.cprToggleText}>
                            {cprActive ? 'إيقاف المترونوم ⏸' : 'بدء إيقاع الضغط (110 BPM) ▶'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    <Text style={styles.messageTime}>{m.time}</Text>
                  </View>
                </View>
              );
            })}

            {isTyping && (
              <View style={[styles.messageWrap, styles.messageWrapAi]}>
                <View style={styles.aiAvatar}>
                  <Text style={{ fontSize: 14 }}>✨</Text>
                </View>
                <View
                  style={[
                    styles.messageBubble,
                    styles.aiBubble,
                    { flexDirection: 'row', alignItems: 'center', gap: 8 },
                  ]}
                >
                  <ActivityIndicator size="small" color="#00E5FF" />
                  <Text style={{ color: '#00E5FF', fontSize: 12, fontWeight: '700' }}>
                    جيميناي الإسعافي يحلل الحالة ويجهّز الخطوات...
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* BOTTOM INPUT BAR */}
          <View style={styles.inputContainer}>
            <TouchableOpacity
              style={[styles.voiceBtn, isVoiceActive && { backgroundColor: '#FF2A55' }]}
              onPress={() => {
                setIsVoiceActive(!isVoiceActive);
                if (!isVoiceActive) {
                  setInputText('شخص سقط فجأة ويعاني من ألم شديد في الصدر وضيق تنفس');
                }
              }}
            >
              <Text style={{ fontSize: 16 }}>{isVoiceActive ? '🔴' : '🎙️'}</Text>
            </TouchableOpacity>

            <TextInput
              style={styles.chatInput}
              placeholder="صِف ما تراه أو اسأل جيميناي الإسعافي..."
              placeholderTextColor="#64748B"
              value={inputText}
              onChangeText={setInputText}
              textAlign="right"
              onSubmitEditing={() => handleSendMessage()}
            />

            <TouchableOpacity style={styles.sendBtn} onPress={() => handleSendMessage()}>
              <Text style={styles.sendBtnText}>إرسال</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {/* TAB 2: CERTIFIED PROTOCOLS LIBRARY */}
      {activeTab === 'library' && (
        <ScrollView
          contentContainerStyle={styles.libraryScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.libraryBanner}>
            <Text style={styles.libraryBannerTitle}>📚 مكتبة بروتوكولات الدفاع المدني الأردني</Text>
            <Text style={styles.libraryBannerSub}>
              جميع البروتوكولات الطبية مخزنة محلياً بالكامل وتعمل 100% بدون اتصال بالإنترنت.
            </Text>
          </View>

          {PRESET_PROMPTS.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.protocolCard}
              onPress={() => {
                setActiveTab('ai');
                handleSendMessage(item.query);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.protocolCardTitle}>{item.title}</Text>
                <Text style={styles.protocolCardDesc}>
                  اضغط لفتح استشارة ذكية مفصلة مع جيميناي الإسعافي
                </Text>
              </View>
              <Text style={{ fontSize: 20, color: '#00E5FF' }}>←</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* BOTTOM NAVIGATION */}
      <BottomNavigation
        currentRoute="firstAid"
        onRouteChange={(route) => {
          if (route === 'home') router.push('/(tabs)');
          else if (route === 'map') router.push('/(tabs)/map');
          else if (route === 'profile') router.push('/(tabs)/profile');
          else if (route === 'emergency') router.push('/(tabs)');
        }}
        onSosPress={() => router.push('/(tabs)')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080D1A',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0E1726',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderWidth: 1,
    borderColor: '#00E5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#F8FAFC',
  },
  aiTag: {
    backgroundColor: 'rgba(0, 229, 255, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  aiTagText: {
    color: '#00E5FF',
    fontSize: 8,
    fontWeight: '900',
    fontFamily: 'monospace',
  },
  headerSub: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 1,
  },
  call911Pill: {
    backgroundColor: '#FF2A55',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    elevation: 3,
  },
  call911Text: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0E1726',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    gap: 6,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#080D1A',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  tabItemActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderColor: '#00E5FF',
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#00E5FF',
  },
  presetWrap: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#080D1A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  presetChip: {
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  presetChipText: {
    color: '#CBD5E1',
    fontSize: 10,
    fontWeight: '700',
  },
  chatScroll: {
    padding: 12,
    paddingBottom: 20,
    gap: 12,
  },
  messageWrap: {
    flexDirection: 'row',
    marginVertical: 4,
    maxWidth: '92%',
  },
  messageWrapAi: {
    alignSelf: 'flex-start',
    gap: 8,
  },
  messageWrapUser: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 229, 255, 0.2)',
    borderWidth: 1,
    borderColor: '#00E5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  messageBubble: {
    borderRadius: 16,
    padding: 12,
  },
  aiBubble: {
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderTopLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
    borderTopRightRadius: 4,
  },
  messageText: {
    fontSize: 12,
    lineHeight: 18,
  },
  aiText: {
    color: '#F8FAFC',
  },
  userText: {
    color: '#00E5FF',
    fontWeight: '600',
  },
  stepsBox: {
    backgroundColor: '#080D1A',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 10,
    marginTop: 10,
    gap: 6,
  },
  stepsHeading: {
    color: '#00E5FF',
    fontWeight: '800',
    fontSize: 11,
    marginBottom: 2,
  },
  stepItemText: {
    color: '#E2E8F0',
    fontSize: 11,
    lineHeight: 16,
  },
  warningsBox: {
    backgroundColor: 'rgba(255, 42, 85, 0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FF2A55',
    padding: 10,
    marginTop: 8,
    gap: 4,
  },
  warningsHeading: {
    color: '#FF2A55',
    fontWeight: '800',
    fontSize: 11,
  },
  warningItemText: {
    color: '#FFA3B5',
    fontSize: 10,
    lineHeight: 14,
  },
  cprToolBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
  },
  cprToolTitle: {
    color: '#F59E0B',
    fontWeight: '800',
    fontSize: 11,
  },
  cprToolSub: {
    color: '#94A3B8',
    fontSize: 9,
    marginTop: 1,
  },
  cprCountBig: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'monospace',
  },
  cprToggleBtn: {
    backgroundColor: '#FF2A55',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  cprToggleText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  messageTime: {
    color: '#64748B',
    fontSize: 8,
    marginTop: 6,
    textAlign: 'left',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#0E1726',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    gap: 8,
  },
  voiceBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatInput: {
    flex: 1,
    backgroundColor: '#080D1A',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#F8FAFC',
    fontSize: 12,
  },
  sendBtn: {
    backgroundColor: '#00E5FF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnText: {
    color: '#080D1A',
    fontWeight: '900',
    fontSize: 11,
  },
  libraryScroll: {
    padding: 14,
    gap: 10,
    paddingBottom: 40,
  },
  libraryBanner: {
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 14,
    padding: 14,
    marginBottom: 6,
  },
  libraryBannerTitle: {
    color: '#00E5FF',
    fontWeight: '800',
    fontSize: 13,
  },
  libraryBannerSub: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 4,
    lineHeight: 15,
  },
  protocolCard: {
    backgroundColor: '#0E1726',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  protocolCardTitle: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 12,
  },
  protocolCardDesc: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 2,
  },
});
