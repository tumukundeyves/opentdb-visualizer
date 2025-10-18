import React, { useEffect, useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

function decodeBase64Safe(s){try{return decodeURIComponent(Array.prototype.map.call(atob(s),c=>'%' + ('00'+c.charCodeAt(0).toString(16)).slice(-2)).join(''))}catch(e){return s}}

export default function App(){
  const [categories,setCategories]=useState([])
  const [questions,setQuestions]=useState([])
  const [selectedCategoryId,setSelectedCategoryId]=useState('all')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState(null)

  useEffect(()=>{
    fetch('https://opentdb.com/api_category.php').then(r=>r.json()).then(d=>setCategories(d.trivia_categories||[])).catch(()=>setError('Failed to load categories'))
  },[])

  useEffect(()=>{
    setLoading(true);fetch('https://opentdb.com/api.php?amount=100&encode=base64').then(r=>r.json()).then(d=>{
      if(d.response_code!==0){setError('API returned no results');setQuestions([])}else{
        const parsed=d.results.map((q,i)=>({
          id:i+1,category:decodeBase64Safe(q.category),difficulty:decodeBase64Safe(q.difficulty),
          question:decodeBase64Safe(q.question),correct_answer:decodeBase64Safe(q.correct_answer),
          incorrect_answers:q.incorrect_answers.map(a=>decodeBase64Safe(a))
        }))
        setQuestions(parsed)
      }}).catch(()=>setError('Failed to fetch questions')).finally(()=>setLoading(false))
  },[])

  const categoriesFromData=useMemo(()=>{const m=new Map();questions.forEach(q=>m.set(q.category,(m.get(q.category)||0)+1));return Array.from(m.entries()).map(([n,c])=>({name:n,count:c}))},[questions])
  const difficultyDistribution=useMemo(()=>{const m={easy:0,medium:0,hard:0};questions.forEach(q=>{if(m[q.difficulty.toLowerCase()]!==undefined)m[q.difficulty.toLowerCase()]++});return Object.keys(m).map(k=>({name:k,value:m[k]}))},[questions])
  const filteredQuestions=useMemo(()=>{if(selectedCategoryId==='all')return questions;const cat=categories.find(c=>String(c.id)===String(selectedCategoryId));if(!cat)return questions;return questions.filter(q=>q.category===cat.name)},[questions,selectedCategoryId,categories])
  const categoryCountsForFiltered=useMemo(()=>{const m=new Map();filteredQuestions.forEach(q=>m.set(q.category,(m.get(q.category)||0)+1));return Array.from(m.entries()).map(([n,c])=>({name:n,count:c}))},[filteredQuestions])
  const COLORS=['#0088FE','#00C49F','#FFBB28','#FF8042','#8884D8','#82ca9d']

  return (<div className='app-container'><header><h1>OpenTDB — Mini Visualizer</h1><p className='muted'>Interactive visualizations from live Open Trivia DB data</p></header>
  <section className='controls'><div><label>Category filter</label><select value={selectedCategoryId} onChange={e=>setSelectedCategoryId(e.target.value)}><option value='all'>All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
  <div className='meta'><div>Total fetched questions: <strong>{questions.length}</strong></div><div>Showing: <strong>{filteredQuestions.length}</strong></div></div></section>
  {loading&&<div className='notice'>Loading questions…</div>}{error&&<div className='error'>{error}</div>}
  {!loading&&!error&&<main className='grid'><div className='card'><h2>Distribution by Category</h2><div style={{height:300}}><ResponsiveContainer><BarChart data={selectedCategoryId==='all'?categoriesFromData:categoryCountsForFiltered}><XAxis dataKey='name' hide={false} tick={{fontSize:12}} interval={0} angle={-20} textAnchor='end'/><YAxis/><Tooltip/><Bar dataKey='count' name='Questions'>{(selectedCategoryId==='all'?categoriesFromData:categoryCountsForFiltered).map((e,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Bar></BarChart></ResponsiveContainer></div></div>
  <div className='card'><h2>Distribution by Difficulty</h2><div style={{height:300}}><ResponsiveContainer><PieChart><Pie data={difficultyDistribution} dataKey='value' nameKey='name' outerRadius={90} label>{difficultyDistribution.map((e,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer></div></div>
  <div className='card wide'><h2>Questions</h2><div className='questions-list'>{filteredQuestions.slice(0,100).map(q=><details key={q.id} className='question-item'><summary>{q.question} <span className='badge'>{q.difficulty}</span></summary><div className='qmeta'>Category: {q.category}</div><div className='answers'><div><strong>Correct:</strong> {q.correct_answer}</div><div><strong>Incorrect:</strong> {q.incorrect_answers.join(' | ')}</div></div></details>)}{filteredQuestions.length===0&&<div className='muted'>No questions for this category.</div>}</div></div></main>}
  <footer><small>This app fetches 100 questions (encode=base64) and visualizes them by category/difficulty.</small></footer></div>)
}