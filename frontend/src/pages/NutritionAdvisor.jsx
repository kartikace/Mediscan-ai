import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AppLayout from '../components/ui/AppLayout'
import { Apple, Droplets, Moon, Activity, Utensils, ChevronDown, ChevronUp, Leaf, Search, Loader, Sparkles } from 'lucide-react'
import { getNutritionPlan } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'
import { format, addDays, subDays, isSameDay, startOfToday } from 'date-fns'

const CONDITIONS = ['Diabetes', 'Hypertension', 'Anemia', 'Kidney Disease', 'Heart Disease', 'Thyroid', 'Obesity', 'PCOD']

const DIET_PLANS = {
  'Diabetes': {
    color: '#00D4AA',
    summary: 'Low glycemic index foods, complex carbs, high fiber. Small frequent meals.',
    foods: ['Whole grains (brown rice, ragi, jowar)', 'Leafy greens (palak, methi, sarson)', 'Dal and legumes', 'Greek yogurt (no sugar)', 'Almonds, walnuts (small portion)', 'Bitter gourd (karela)'],
    avoid: ['White rice, maida', 'Sugary drinks, juices', 'Packaged snacks, biscuits', 'Deep fried foods', 'White bread', 'Potatoes in excess'],
    mealPlan: {
      breakfast: 'Ragi dosa + vegetable sambhar + 1 cup green tea',
      midMorning: '10 almonds or 1 small fruit (guava)',
      lunch: 'Brown rice + dal + sabzi + salad + curd',
      evening: 'Sprouts chaat or cucumber sticks',
      dinner: '2 whole wheat roti + dal + sabzi (light)',
    },
    ayurveda: ['Methi seeds soaked overnight, drink water + eat seeds', 'Karela (bitter gourd) juice 30ml morning', 'Jamun seeds powder — consult doctor', 'Amla juice 20ml daily'],
  },
  'Hypertension': {
    color: '#FF6B9D',
    summary: 'DASH diet approach: low sodium, high potassium, low saturated fat.',
    foods: ['Bananas, oranges (potassium)', 'Beets, leafy greens', 'Oats, whole grains', 'Low-fat dairy', 'Garlic, onion', 'Fatty fish (salmon, mackerel)'],
    avoid: ['High-sodium foods, namkeen', 'Papad, pickles, achaar', 'Processed meats, sausages', 'Alcohol', 'Excess caffeine', 'Red meat'],
    mealPlan: {
      breakfast: 'Oats porridge + banana + herbal tea',
      midMorning: 'Fresh fruit (not juice)',
      lunch: 'Multigrain roti + dal + steamed sabzi + salad',
      evening: 'Buttermilk (no salt) or coconut water',
      dinner: '1-2 roti + vegetable soup + salad',
    },
    ayurveda: ['Garlic: 2 raw cloves morning on empty stomach', 'Arjuna bark tea (consult doctor)', 'Hibiscus tea', 'Sarpagandha — only under supervision'],
  },
  'Anemia': {
    color: '#FF3B4E',
    summary: 'Iron-rich foods + Vitamin C for absorption. Avoid iron blockers.',
    foods: ['Spinach, kaddu, palak', 'Pomegranate, dates, anjeer', 'Jaggery (gud)', 'Liver (non-veg)', 'Rajma, chana, lentils', 'Sesame seeds (til)', 'Moringa (drumstick) leaves'],
    avoid: ['Tea/coffee WITH meals (blocks iron)', 'Excess calcium supplements with iron', 'Antacids with iron-rich meals', 'Phytate-rich foods in large amounts'],
    mealPlan: {
      breakfast: 'Moong dal cheela + tomato chutney (Vit C) + amla juice',
      midMorning: '2-3 dates or pomegranate',
      lunch: 'Palak paneer/dal + rice/roti + lemon squeeze on food',
      evening: 'Jaggery and sesame seed chikki',
      dinner: 'Rajma/chana curry + roti + salad with lemon',
    },
    ayurveda: ['Amla (Vitamin C for iron absorption)', 'Ashwagandha for fatigue', 'Punarnava for blood building', 'Blackstrap molasses in warm water'],
  },
  'Kidney Disease': {
    color: '#7B61FF',
    summary: 'Low potassium, low phosphorus, controlled protein. Fluid as advised.',
    foods: ['Apple, grapes, pineapple', 'Cabbage, cauliflower, radish', 'White bread (low K)', 'Egg whites', 'Rice (rinsed)', 'Berries (small portions)'],
    avoid: ['Bananas, oranges, potatoes', 'Tomatoes, spinach', 'High-protein foods', 'Packaged salty foods', 'Dairy in excess', 'Whole grains in excess'],
    mealPlan: {
      breakfast: 'White bread toast + egg white omelette + apple',
      midMorning: 'Grapes or watermelon (small)',
      lunch: 'Boiled rice + cauliflower sabzi + cabbage salad',
      evening: 'Plain crackers',
      dinner: '1 roti + ridge gourd sabzi + boiled egg white',
    },
    ayurveda: ['Punarnava — traditional kidney support (ask doctor)', 'Varuna bark — consult nephrologist first', 'Avoid all OTC kidney "cures" without doctor'],
  },
  'Heart Disease': {
    color: '#FF3B4E',
    summary: 'Mediterranean-style diet: healthy fats, omega-3s, low saturated fat.',
    foods: ['Fatty fish (salmon, sardines)', 'Walnuts, flaxseeds', 'Olive oil, mustard oil', 'Fruits and vegetables', 'Whole grains', 'Berries, dark grapes'],
    avoid: ['Saturated fats (butter, ghee in excess)', 'Trans fats (vanaspati)', 'Processed meats', 'Salt in excess', 'Sugary foods', 'Full-fat dairy in excess'],
    mealPlan: {
      breakfast: 'Oats + flaxseeds + berries + green tea',
      midMorning: 'Walnuts (4-5) + small fruit',
      lunch: 'Multigrain roti + fish curry or dal + salad',
      evening: 'Green tea + roasted chana',
      dinner: 'Light vegetable soup + 1 roti + grilled veggie',
    },
    ayurveda: ['Arjuna bark tea — traditional heart tonic', 'Garlic daily in food', 'Triphala for cholesterol', 'Avoid stress — yoga + pranayama'],
  },
  'Thyroid': { color: '#00B4D8', summary: 'Balanced iodine, selenium-rich foods. Avoid goitrogens in excess.', foods: ['Iodized salt', 'Seafood, seaweed', 'Eggs, dairy', 'Brazil nuts (selenium)', 'Berries', 'Lean protein'], avoid: ['Raw cruciferous veggies in large amounts', 'Soy products in excess', 'Processed foods', 'Excess sugar', 'Gluten (if sensitive)'], mealPlan: { breakfast: 'Eggs + multigrain toast + orange', midMorning: 'Brazil nuts (2) + fruit', lunch: 'Brown rice + fish/dal + salad', evening: 'Yogurt + seeds', dinner: 'Lean protein + vegetables + roti' }, ayurveda: ['Ashwagandha for hypothyroid support', 'Kanchanar Guggulu (consult doctor)', 'Avoid raw goitrogenic foods'] },
  'Obesity': { color: '#FFB74D', summary: 'Calorie deficit with high protein, high fiber, low processed carbs.', foods: ['High fiber veggies', 'Lean protein (dal, paneer, chicken)', 'Whole fruits', 'Water before meals', 'Green tea', 'Whole grains in moderation'], avoid: ['Sugary drinks, cold drinks', 'Fried snacks', 'Maida products', 'Excess rice/bread', 'Late-night eating', 'Ultra-processed food'], mealPlan: { breakfast: 'Moong dal chilla + green chutney + black coffee', midMorning: 'Apple or cucumber slices', lunch: '1 roti + dal + salad (large) + sabzi', evening: 'Buttermilk or herbal tea', dinner: 'Soup + salad + 1 small roti + sabzi' }, ayurveda: ['Triphala powder at night', 'Vijayasar herbal water', 'Medohar Guggulu (doctor supervision)', 'Regular yoga/exercise essential'] },
  'PCOD': { color: '#FF6B9D', summary: 'Low GI, anti-inflammatory. Balance insulin and hormones naturally.', foods: ['Leafy greens', 'Berries, citrus', 'Whole grains', 'Lean protein', 'Healthy fats (nuts, avocado)', 'Turmeric, cinnamon'], avoid: ['Sugar and refined carbs', 'Dairy in excess (controversial)', 'Saturated fats', 'Alcohol', 'Soy in large amounts', 'Caffeine excess'], mealPlan: { breakfast: 'Overnight oats + chia seeds + berries', midMorning: 'Mixed nuts + green tea', lunch: 'Quinoa/brown rice + dal + salad + curd', evening: 'Sprouts + cucumber', dinner: '2 roti + lean protein + sabzi' }, ayurveda: ['Shatavari for hormonal balance', 'Ashwagandha for stress', 'Spearmint tea', 'Cinnamon water morning'] },
}

const LIFESTYLE_TIPS = [
  { icon: Activity, title: 'Exercise', color: '#00D4AA', tips: ['30 min brisk walk daily minimum', 'Yoga — Anulom Vilom pranayama', 'Strength training 2-3x/week', 'Avoid strenuous exercise if BP > 160'] },
  { icon: Droplets, title: 'Hydration', color: '#00B4D8', tips: ['8–10 glasses water/day', 'Coconut water for electrolytes', 'Warm water with lemon morning', 'Avoid sodas and packaged juices'] },
  { icon: Moon, title: 'Sleep', color: '#7B61FF', tips: ['7–8 hours quality sleep', 'Fixed sleep/wake schedule', 'No screens 1hr before bed', 'Cool, dark room for better sleep'] },
]

export default function NutritionAdvisor() {
  const API_BASE = ''
  const [selected, setSelected] = useState('Diabetes')
  const [expanded, setExpanded] = useState('mealPlan')
  const [customCondition, setCustomCondition] = useState('')
  const [aiPlan, setAiPlan] = useState(null)
  const [aiConditionName, setAiConditionName] = useState('')
  const [loadingAi, setLoadingAi] = useState(false)
  const [usingAi, setUsingAi] = useState(false)
  
  // New States
  const [dietType, setDietType] = useState('Vegetarian')
  const [customPreference, setCustomPreference] = useState('')
  const [activeTab, setActiveTab] = useState('advisor') // 'advisor' | 'tracker'
  const [currentDate, setCurrentDate] = useState(new Date())
  const [dailyLog, setDailyLog] = useState({
    meals: { breakfast: [], mid_morning: [], lunch: [], evening: [], dinner: [] },
    water: 0,
    macros: { protein: 0, carbs: 0, fats: 0 },
    target: 2000,
    consumed: 0
  })
  const [streak, setStreak] = useState(0)
  const [loadingLog, setLoadingLog] = useState(false)
  
  const { user } = useAuthStore()

  const plan = usingAi && aiPlan ? aiPlan : DIET_PLANS[selected]

  // Fetch Log from Supabase
  useEffect(() => {
    if (user && activeTab === 'tracker') {
      fetchDailyLog()
      fetchStreak()
    }
  }, [user, currentDate, activeTab])

  const fetchDailyLog = async () => {
    setLoadingLog(true)
    const token = localStorage.getItem('mediscan_token')
    try {
      const dateStr = format(currentDate, 'yyyy-MM-dd')
      const resp = await fetch(`${API_BASE}/api/nutrition/log?date=${dateStr}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!resp.ok) throw new Error('Failed to fetch log')
      const data = await resp.json()

      if (data) {
        setDailyLog({
          meals: data.meals,
          water: data.water_intake,
          macros: data.macros,
          target: data.target_calories,
          consumed: calculateTotalCalories(data.meals)
        })
      } else {
        // Reset for new day
        setDailyLog({
          meals: { breakfast: [], mid_morning: [], lunch: [], evening: [], dinner: [] },
          water: 0,
          macros: { protein: 0, carbs: 0, fats: 0 },
          target: 2000,
          consumed: 0
        })
      }
    } catch (err) {
      console.error('Error fetching log:', err)
    } finally {
      setLoadingLog(false)
    }
  }

  const saveDailyLog = async (updatedLog) => {
    if (!user) return
    const token = localStorage.getItem('mediscan_token')
    try {
      const dateStr = format(currentDate, 'yyyy-MM-dd')
      const payload = {
        date: dateStr,
        meals: updatedLog.meals,
        water_intake: updatedLog.water,
        macros: updatedLog.macros,
        target_calories: updatedLog.target
      }

      const resp = await fetch(`${API_BASE}/api/nutrition/log`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (!resp.ok) throw new Error('Failed to save log')
    } catch (err) {
      console.error('Error saving log:', err)
      toast.error('Could not save progress')
    }
  }

  const fetchStreak = async () => {
    if (!user) return
    const token = localStorage.getItem('mediscan_token')
    try {
      const resp = await fetch(`${API_BASE}/api/nutrition/streak`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!resp.ok) throw new Error('Failed to fetch streak')
      const data = await resp.json()
      
      let currentStreak = 0
      let lastDate = startOfToday()
      
      // Check if logged today or yesterday
      for (let i = 0; i < data.length; i++) {
        const d = new Date(data[i].date)
        const diff = Math.floor((lastDate - d) / (1000 * 60 * 60 * 24))
        
        if (diff <= 1) {
          currentStreak++
          lastDate = d
        } else {
          break
        }
      }
      setStreak(currentStreak)
    } catch (err) {
      console.error('Error fetching streak:', err)
    }
  }

  const calculateTotalCalories = (meals) => {
    return Object.values(meals).flat().reduce((acc, item) => acc + (item.calories || 0), 0)
  }

  const addFoodItem = (slot, item, calories) => {
    const newMeals = { ...dailyLog.meals, [slot]: [...dailyLog.meals[slot], { item, calories, done: true, id: Date.now() }] }
    const newConsumed = calculateTotalCalories(newMeals)
    const updated = { ...dailyLog, meals: newMeals, consumed: newConsumed }
    setDailyLog(updated)
    saveDailyLog(updated)
  }

  const toggleMealDone = (slot, itemId) => {
    const newMeals = { ...dailyLog.meals }
    newMeals[slot] = newMeals[slot].map(m => m.id === itemId ? { ...m, done: !m.done } : m)
    const updated = { ...dailyLog, meals: newMeals }
    setDailyLog(updated)
    saveDailyLog(updated)
  }

  const updateWater = (val) => {
    const updated = { ...dailyLog, water: Math.max(0, dailyLog.water + val) }
    setDailyLog(updated)
    saveDailyLog(updated)
  }

  const updateMacros = (key, val) => {
    const updated = { ...dailyLog, macros: { ...dailyLog.macros, [key]: Math.max(0, val) } }
    setDailyLog(updated)
    saveDailyLog(updated)
  }

  const fetchAiPlan = async () => {
    if (!customCondition.trim()) return
    const conditionToFetch = customCondition.trim()
    setLoadingAi(true)
    try {
      const data = await getNutritionPlan(conditionToFetch, 30, dietType, customPreference)
      // Transform API response to match our plan structure
      const transformedPlan = {
        color: '#0066CC',
        summary: data.summary || `AI-generated nutrition plan for ${conditionToFetch}`,
        foods: data.recommended_foods || ['Loading...'],
        avoid: data.foods_to_avoid || ['Loading...'],
        mealPlan: data.meal_plan ? {
          breakfast: data.meal_plan.breakfast || '',
          midMorning: data.meal_plan.mid_morning || data.meal_plan.midMorning || '',
          lunch: data.meal_plan.lunch || '',
          evening: data.meal_plan.evening_snack || data.meal_plan.evening || '',
          dinner: data.meal_plan.dinner || '',
        } : null,
        ayurveda: data.ayurvedic_tips || data.ayurveda || ['Consult an Ayurvedic practitioner for condition-specific remedies'],
      }
      setAiPlan(transformedPlan)
      setAiConditionName(conditionToFetch)
      setUsingAi(true)
      toast.success(`Nutrition plan generated for ${conditionToFetch}!`)
    } catch (err) {
      console.error('AI plan error:', err)
      // If it matches an existing condition, fall back to hardcoded
      const match = CONDITIONS.find(c => c.toLowerCase() === conditionToFetch.toLowerCase())
      if (match) {
        setSelected(match)
        setUsingAi(false)
        toast.success(`Showing ${match} plan`)
      } else {
        toast.error('Could not generate plan. Try a different condition or select from presets.')
      }
    } finally {
      setLoadingAi(false)
    }
  }

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 className="font-head" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
            <span className="gradient-text">Nutrition & Lifestyle</span>
          </h1>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p className="text-muted">Personalized diet plans, ayurvedic remedies, and daily tracker.</p>
            <div className="glass" style={{ display: 'flex', padding: 4, borderRadius: 12 }}>
              <button onClick={() => setActiveTab('advisor')}
                style={{ padding: '8px 16px', borderRadius: 8, fontSize: '0.85rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s', background: activeTab === 'advisor' ? 'var(--teal)' : 'transparent', color: activeTab === 'advisor' ? 'white' : 'var(--gray)' }}>
                AI Advisor
              </button>
              <button onClick={() => setActiveTab('tracker')}
                style={{ padding: '8px 16px', borderRadius: 8, fontSize: '0.85rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s', background: activeTab === 'tracker' ? 'var(--teal)' : 'transparent', color: activeTab === 'tracker' ? 'white' : 'var(--gray)' }}>
                Daily Tracker
              </button>
            </div>
          </div>
        </div>

        {activeTab === 'advisor' ? (
          <>

        {/* Condition selector */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {CONDITIONS.map(c => (
            <button key={c} onClick={() => { setSelected(c); setUsingAi(false); setAiPlan(null) }}
              className={`chip ${selected === c && !usingAi ? 'selected' : ''}`}
              style={selected === c && !usingAi ? { color: DIET_PLANS[c]?.color, borderColor: DIET_PLANS[c]?.color } : {}}>
              {c}
            </button>
          ))}
        </div>

        {/* Custom condition search & Preferences */}
        <div className="glass" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Sparkles size={16} style={{ color: 'var(--teal)' }} />
            <span className="font-head" style={{ fontSize: '0.95rem' }}>AI Personalized Nutrition Engine</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
            {/* Diet Type Toggle */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--gray)', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>1. DIET TYPE</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['Vegetarian', 'Non-Vegetarian', 'Eggetarian'].map(t => (
                  <button key={t} onClick={() => setDietType(t)}
                    style={{
                      flex: 1, padding: '10px 8px', borderRadius: 10, fontSize: '0.78rem', cursor: 'pointer', transition: 'all 0.2s',
                      background: dietType === t ? 'rgba(0,102,204,0.1)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${dietType === t ? 'var(--teal)' : 'var(--glass-border)'}`,
                      color: dietType === t ? 'var(--teal)' : 'var(--gray)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}>
                    <span style={{ fontSize: '1.1rem' }}>{t === 'Vegetarian' ? '🥗' : t === 'Non-Vegetarian' ? '🍗' : '🥚'}</span>
                    <span className="font-head" style={{ fontWeight: dietType === t ? 700 : 400 }}>{t}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Preference */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--gray)', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>2. PREFERENCES / RESTRICTIONS</label>
              <input
                className="input-glass"
                value={customPreference}
                onChange={e => setCustomPreference(e.target.value)}
                placeholder="e.g. Jain, South Indian, No Onion-Garlic, Budget-friendly..."
                style={{ fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(0,102,204,0.1)', paddingTop: 16 }}>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--gray)', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>3. CONDITION / GOAL</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray)' }} />
                <input
                  className="input-glass"
                  value={customCondition}
                  onChange={e => setCustomCondition(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') fetchAiPlan() }}
                  placeholder="e.g. PCOD, Thyroid, Anemia, Weight Loss, Fatty Liver..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <button className="btn-primary" onClick={fetchAiPlan} disabled={loadingAi || !customCondition.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', minWidth: 160, justifyContent: 'center' }}>
                {loadingAi ? <><Loader size={16} className="spin-fast" /> Analyzing...</> : <><Sparkles size={16} /> Generate AI Plan</>}
              </button>
            </div>
            <p className="text-muted" style={{ fontSize: '0.7rem', marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Leaf size={12} style={{ color: '#00E676' }} /> Our AI considers Indian regional cuisines and traditional Ayurvedic principles.
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={selected} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="nutrition-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, marginBottom: 20 }}>

              {/* Main Diet Info */}
              <div className="glass" style={{ padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: plan.color, boxShadow: `0 0 8px ${plan.color}` }} />
                  <h2 className="font-head" style={{ fontSize: '1.1rem', color: plan.color, textTransform: 'capitalize' }}>
                    Diet Plan: {usingAi ? aiConditionName : selected}
                  </h2>
                </div>
                <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: 20, lineHeight: 1.6 }}>{plan.summary}</p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <div>
                    <p className="font-mono" style={{ fontSize: '0.62rem', color: '#00E676', marginBottom: 10, letterSpacing: '1.5px' }}>✅ EAT MORE</p>
                    {plan.foods.map((f, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                        <span style={{ color: '#00E676', fontSize: '0.75rem', marginTop: 2 }}>●</span>
                        <span style={{ fontSize: '0.85rem', color: 'var(--gray-light)', lineHeight: 1.4 }}>{f}</span>
                      </motion.div>
                    ))}
                  </div>
                  <div>
                    <p className="font-mono" style={{ fontSize: '0.62rem', color: '#FF3B4E', marginBottom: 10, letterSpacing: '1.5px' }}>🚫 AVOID</p>
                    {plan.avoid.map((f, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                        style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                        <span style={{ color: '#FF3B4E', fontSize: '0.75rem', marginTop: 2 }}>✗</span>
                        <span style={{ fontSize: '0.85rem', color: 'var(--gray)' }}>{f}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Meal Plan Accordion */}
                <div style={{ marginTop: 20, borderTop: '1px solid var(--glass-border)', paddingTop: 16 }}>
                  <button onClick={() => setExpanded(expanded === 'mealPlan' ? null : 'mealPlan')}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Utensils size={15} style={{ color: plan.color }} />
                      <span className="font-head" style={{ fontSize: '0.9rem', color: 'var(--white)' }}>Sample Day Meal Plan</span>
                    </div>
                    {expanded === 'mealPlan' ? <ChevronUp size={16} style={{ color: 'var(--gray)' }} /> : <ChevronDown size={16} style={{ color: 'var(--gray)' }} />}
                  </button>
                  <AnimatePresence>
                    {expanded === 'mealPlan' && plan.mealPlan && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                        <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                          {Object.entries(plan.mealPlan).map(([time, meal]) => (
                            <div key={time} style={{
                              display: 'flex', gap: 12, padding: '10px 14px', borderRadius: 10,
                              background: `${plan.color}08`, border: `1px solid ${plan.color}20`,
                            }}>
                              <span style={{ fontFamily: 'var(--font-head)', fontSize: '0.7rem', color: plan.color, textTransform: 'capitalize', minWidth: 90 }}>
                                {time.replace(/([A-Z])/g, ' $1').trim()}
                              </span>
                              <span style={{ fontSize: '0.83rem', color: 'var(--gray-light)' }}>{meal}</span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Right: Ayurveda + Tips */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Ayurvedic */}
                <div className="glass" style={{ padding: 20, borderLeft: `3px solid #00E676` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <Leaf size={16} style={{ color: '#00E676' }} />
                    <h3 className="font-head" style={{ fontSize: '0.88rem', color: '#00E676' }}>Ayurvedic Remedies</h3>
                  </div>
                  <div className="disclaimer" style={{ marginBottom: 10, fontSize: '0.72rem' }}>
                    ⚠️ Complementary only — NOT a replacement for medicine.
                  </div>
                  {plan.ayurveda?.map((r, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <span style={{ color: '#00E676', fontSize: '0.8rem' }}>🌿</span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--gray)', lineHeight: 1.5 }}>{r}</span>
                    </div>
                  ))}
                </div>

                {/* Lifestyle */}
                {LIFESTYLE_TIPS.map(({ icon: Icon, title, color, tips }) => (
                  <div key={title} style={{ padding: 16, background: `${color}08`, border: `1px solid ${color}20`, borderRadius: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                      <Icon size={16} style={{ color }} />
                      <span className="font-head" style={{ color, fontSize: '0.88rem' }}>{title}</span>
                    </div>
                    {tips.map((t, i) => (
                      <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 5 }}>
                        <span style={{ color, fontSize: '0.7rem', marginTop: 2 }}>▸</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--gray)', lineHeight: 1.5 }}>{t}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="disclaimer">
              ⚠️ These are general dietary recommendations. Consult a registered dietitian or your doctor for a personalized nutrition plan, especially if on medication.
            </div>
          </motion.div>
        </AnimatePresence>
        </>
        ) : (
          /* DAILY TRACKER UI */
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            {/* Header / Date Nav */}
            <div className="glass" style={{ padding: 20, marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <button onClick={() => setCurrentDate(subDays(currentDate, 1))} className="btn-icon" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <ChevronDown size={20} style={{ transform: 'rotate(90deg)' }} />
                </button>
                <div style={{ textAlign: 'center', minWidth: 140 }}>
                  <h3 className="font-head" style={{ fontSize: '1rem', margin: 0 }}>{isSameDay(currentDate, new Date()) ? 'Today' : format(currentDate, 'EEE, dd MMM')}</h3>
                  <p className="font-mono" style={{ fontSize: '0.65rem', color: 'var(--gray)', margin: 0 }}>LOG YOUR PROGRESS</p>
                </div>
                <button onClick={() => setCurrentDate(addDays(currentDate, 1))} className="btn-icon" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <ChevronDown size={20} style={{ transform: 'rotate(-90deg)' }} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {loadingLog && <Loader size={16} className="spin-fast" style={{ color: 'var(--teal)' }} />}
                {streak > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,152,0,0.1)', padding: '6px 12px', borderRadius: 20, border: '1px solid rgba(255,152,0,0.2)' }}>
                    <Sparkles size={16} style={{ color: '#FF9800' }} />
                    <span className="font-head" style={{ color: '#FF9800', fontSize: '0.85rem' }}>{streak} Day Streak 🔥</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
              {/* Left Column: Meal Planner */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {['breakfast', 'mid_morning', 'lunch', 'evening', 'dinner'].map((slot) => (
                  <div key={slot} className="glass" style={{ padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Utensils size={18} style={{ color: 'var(--teal)' }} />
                        <h4 className="font-head" style={{ fontSize: '0.95rem', textTransform: 'capitalize' }}>{slot.replace('_', ' ')}</h4>
                      </div>
                      <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>
                        {dailyLog.meals[slot].reduce((acc, m) => acc + m.calories, 0)} kcal
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {dailyLog.meals[slot].map((m) => (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <input type="checkbox" checked={m.done} onChange={() => toggleMealDone(slot, m.id)} style={{ cursor: 'pointer' }} />
                            <span style={{ fontSize: '0.85rem', color: m.done ? 'var(--gray)' : 'var(--white)', textDecoration: m.done ? 'line-through' : 'none' }}>{m.item}</span>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>{m.calories} kcal</span>
                        </div>
                      ))}
                      
                      {/* Add Item Form */}
                      <form onSubmit={(e) => {
                        e.preventDefault()
                        const item = e.target.item.value
                        const cal = parseInt(e.target.cal.value) || 0
                        if (item) {
                          addFoodItem(slot, item, cal)
                          e.target.reset()
                        }
                      }} style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <input name="item" placeholder="Add food..." className="input-glass" style={{ flex: 1, fontSize: '0.8rem', padding: '8px 12px' }} />
                        <input name="cal" type="number" placeholder="kcal" className="input-glass" style={{ width: 80, fontSize: '0.8rem', padding: '8px 12px' }} />
                        <button type="submit" className="btn-primary" style={{ padding: '8px 12px', fontSize: '0.8rem' }}>+</button>
                      </form>
                    </div>
                  </div>
                ))}
              </div>

              {/* Right Column: Stats & Water */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Calorie Progress */}
                <div className="glass" style={{ padding: 24, textAlign: 'center' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <p className="font-mono" style={{ fontSize: '0.65rem', color: 'var(--gray)', letterSpacing: '2px' }}>CALORIE TARGET</p>
                    <button onClick={() => {
                      const newTarget = prompt('Enter new daily calorie target:', dailyLog.target)
                      if (newTarget) {
                        const updated = { ...dailyLog, target: parseInt(newTarget) }
                        setDailyLog(updated)
                        saveDailyLog(updated)
                      }
                    }} style={{ background: 'none', border: 'none', color: 'var(--teal)', fontSize: '0.7rem', cursor: 'pointer' }}>Edit</button>
                  </div>
                  <div style={{ position: 'relative', width: 140, height: 140, margin: '0 auto 20px' }}>
                    <svg width="140" height="140" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                      <circle cx="50" cy="50" r="45" fill="none" stroke="var(--teal)" strokeWidth="8"
                        strokeDasharray={`${(dailyLog.consumed / dailyLog.target) * 283} 283`}
                        strokeLinecap="round" transform="rotate(-90 50 50)" />
                    </svg>
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
                      <span className="font-head" style={{ fontSize: '1.4rem' }}>{dailyLog.consumed}</span>
                      <p className="font-mono" style={{ fontSize: '0.6rem', color: 'var(--gray)', margin: 0 }}>/ {dailyLog.target}</p>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>{dailyLog.target - dailyLog.consumed > 0 ? `${dailyLog.target - dailyLog.consumed} kcal remaining` : 'Target reached! 🎉'}</p>
                </div>

                {/* Macros */}
                <div className="glass" style={{ padding: 20 }}>
                  <h4 className="font-head" style={{ fontSize: '0.9rem', marginBottom: 16 }}>Macros Breakdown</h4>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {['protein', 'carbs', 'fats'].map((m) => (
                      <div key={m}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span className="font-mono" style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--gray)' }}>{m}</span>
                          <span style={{ fontSize: '0.8rem' }}>{dailyLog.macros[m]}g</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input type="range" min="0" max="300" value={dailyLog.macros[m]} onChange={(e) => updateMacros(m, parseInt(e.target.value))}
                            style={{ flex: 1, accentColor: 'var(--teal)' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Water Tracker */}
                <div className="glass" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Droplets size={18} style={{ color: '#00B4D8' }} />
                      <h4 className="font-head" style={{ fontSize: '0.9rem' }}>Water Intake</h4>
                    </div>
                    <span className="font-head" style={{ fontSize: '1rem', color: '#00B4D8' }}>{dailyLog.water} / 8</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                    {[...Array(8)].map((_, i) => (
                      <button key={i} onClick={() => updateWater(i < dailyLog.water ? -1 : 1)}
                        style={{
                          aspectRatio: '1', borderRadius: 8, border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                          background: i < dailyLog.water ? 'rgba(0,180,216,0.2)' : 'rgba(255,255,255,0.05)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: i < dailyLog.water ? '#00B4D8' : 'rgba(255,255,255,0.2)'
                        }}>
                        <Droplets size={20} fill={i < dailyLog.water ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                  <p className="text-muted" style={{ fontSize: '0.7rem', marginTop: 12, textAlign: 'center' }}>Aim for at least 2-3 liters (8-10 glasses) daily.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </AppLayout>
  )
}
