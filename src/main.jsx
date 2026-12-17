import React from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { Users, CalendarDays, ShieldCheck, LogOut, RefreshCw, CheckCircle2, XCircle, AlertCircle, Plus, Trash2, ClipboardList } from "lucide-react";
import "./style.css";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

function App() {
  const [session,setSession] = React.useState(null);
  const [tab,setTab] = React.useState("public");
  const [adminSection,setAdminSection] = React.useState("home");
  const [loading,setLoading] = React.useState(true);
  const [busy,setBusy] = React.useState(false);
  const [error,setError] = React.useState("");
  const [notice,setNotice] = React.useState("");
  const [players,setPlayers] = React.useState([]);
  const [categories,setCategories] = React.useState([]);
  const [teams,setTeams] = React.useState([]);
  const [matches,setMatches] = React.useState([]);
  const [matchDays,setMatchDays] = React.useState([]);
  const [attendance,setAttendance] = React.useState([]);
  const [matchDayAttendance,setMatchDayAttendance] = React.useState([]);
  const [playerGroup,setPlayerGroup] = React.useState("");
  const [playerMatchDayId,setPlayerMatchDayId] = React.useState("");
  const [compositionPlayerIds,setCompositionPlayerIds] = React.useState([]);
  const [compositionNotes,setCompositionNotes] = React.useState("");
  const [currentComposition,setCurrentComposition] = React.useState(null);
  const [compositionLoading,setCompositionLoading] = React.useState(false);
  const [burnWarnings,setBurnWarnings] = React.useState([]);
  const [burnChecking,setBurnChecking] = React.useState(false);
  const [burnRecords,setBurnRecords] = React.useState([]);
  const [burnCategoryFilter,setBurnCategoryFilter] = React.useState("all");
  const [publishedCompositions,setPublishedCompositions] = React.useState([]);
  const [compositionStatuses,setCompositionStatuses] = React.useState([]);
  const [dashboardCategory,setDashboardCategory] = React.useState("all");
  const [chosenMatch,setChosenMatch] = React.useState("");
  const [chosenPlayer,setChosenPlayer] = React.useState("");
  const [status,setStatus] = React.useState("");
  const [email,setEmail] = React.useState("");
  const [password,setPassword] = React.useState("");
  const [newPlayer,setNewPlayer] = React.useState("");
  const [newCategory,setNewCategory] = React.useState("");
  const [newTeam,setNewTeam] = React.useState("");
  const [newTeamCategory,setNewTeamCategory] = React.useState("");
  const [newTeamRank,setNewTeamRank] = React.useState("1");
  const [teamEdits,setTeamEdits] = React.useState({});
  const [playerCategoryDrafts,setPlayerCategoryDrafts] = React.useState({});
  const [editingPlayerId,setEditingPlayerId] = React.useState(null);
  const [playerNameDraft,setPlayerNameDraft] = React.useState("");
  const [newMatch,setNewMatch] = React.useState({team_id:"",match_day_id:"",opponent:"",match_time:"",is_home:true});
  const [newMatchDay,setNewMatchDay] = React.useState({group:"shared",title:"J1",match_date:""});

  React.useEffect(()=>{
    if(!supabase){setLoading(false);setError("Configuration Supabase manquante. Ajoutez les variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.");return;}
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);

  const load = React.useCallback(async()=>{
    if(!supabase)return;
    setLoading(true);setError("");
    try {
      const [roster,cat,team,match,days,published] = await Promise.all([
        supabase.rpc("get_public_roster"),
        supabase.from("categories").select("*").order("name"),
        supabase.from("teams").select("*").order("name"),
        supabase.from("matches").select("*").order("match_date"),
        supabase.from("match_days").select("*").order("match_date"),
        supabase.from("compositions").select("*, composition_players(player_id, position)").eq("status","published").order("published_at",{ascending:false})
      ]);
      if(roster.error) throw roster.error;
      if(cat.error) throw cat.error;
      if(team.error) throw team.error;
      if(match.error) throw match.error;
      if(days.error) throw days.error;
      if(published.error) throw published.error;
      setPublishedCompositions(published.data||[]);
      const rosterRows=roster.data||[];
      const categoryRowsByPlayer={};
      for(const row of rosterRows){
        const id=row.player_id||row.id;
        if(!id)continue;
        if(!categoryRowsByPlayer[id])categoryRowsByPlayer[id]=[];
        if(row.category_id&&!categoryRowsByPlayer[id].includes(row.category_id))categoryRowsByPlayer[id].push(row.category_id);
      }
      let playerRows;
      if(session){
        const [allPlayers,playerCategoryRows]=await Promise.all([
          supabase.from("players").select("*").order("name"),
          supabase.from("player_categories").select("player_id, category_id")
        ]);
        if(allPlayers.error)throw allPlayers.error;
