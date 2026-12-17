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
        if(playerCategoryRows.error)throw playerCategoryRows.error;
        const map={};
        for(const row of playerCategoryRows.data||[]){if(!map[row.player_id])map[row.player_id]=[];map[row.player_id].push(row.category_id);}
        playerRows=(allPlayers.data||[]).map(p=>({...p,category_ids:map[p.id]||[]}));
      }else{
        const unique={};
        for(const row of rosterRows){
          const id=row.player_id||row.id;
          if(id&&!unique[id])unique[id]={id,player_id:id,name:row.player_name||row.name,player_name:row.player_name||row.name,category_ids:categoryRowsByPlayer[id]||[]};
        }
        playerRows=Object.values(unique);
      }
      setPlayers(playerRows);
      setCategories(cat.data||[]);
      setTeams(team.data||[]);
      setMatches(match.data||[]);
      setMatchDays(days.data||[]);
      if(!chosenMatch && match.data?.length) setChosenMatch(match.data[0].id);
      if(!chosenPlayer && rosterRows.length) setChosenPlayer(rosterRows[0].player_id || rosterRows[0].id);
      if(session){
        const [a,md,b,c]=await Promise.all([
          supabase.from("attendance").select("*"),
          supabase.from("match_day_attendance").select("*"),
          supabase.from("burn_match_records").select("*").order("match_date",{ascending:false}),
          supabase.from("compositions").select("id, match_id, team_id, status, version").order("version",{ascending:false})
        ]);
        if(a.error)throw a.error;
        if(md.error)throw md.error;
        setAttendance(a.data||[]);
        setMatchDayAttendance(md.data||[]);
        if(b.error)throw b.error;
        if(c.error)throw c.error;
        setBurnRecords(b.data||[]);
        setCompositionStatuses(c.data||[]);
      } else {
        setAttendance([]);
        setMatchDayAttendance([]);
        setBurnRecords([]);
        setCompositionStatuses([]);
      }
    } catch(e){setError(e.message||"Impossible de charger les données.");}
    finally{setLoading(false);}
  },[session,chosenMatch,chosenPlayer]);

  React.useEffect(()=>{load();},[load]);

  const playerId = p => p.player_id || p.id;
  const playerName = p => p.player_name || p.name || "Joueur";
  const categoryId = p => p.category_id || p.categoryid;
  const todayLocal = (()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;})();
  const upcomingMatches = matches.filter(m=>m.match_date>=todayLocal).sort((a,b)=>a.match_date.localeCompare(b.match_date));
  const selectedMatch = matches.find(m=>m.id===chosenMatch);
  const selectedPlayerRow = players.find(p=>playerId(p)===chosenPlayer);
  const playerCategoryIds = p => p.category_ids || (categoryId(p)?[categoryId(p)]:[]);
  const normalizedCategory = id => (categories.find(c=>c.id===id)?.name||"").toLocaleLowerCase("fr");
  const groupForCategory = id => normalizedCategory(id).includes("senior") ? "seniors" : "shared";
  const dayForMatch = m => matchDays.find(d=>d.id===m?.match_day_id) || matchDays.find(d=>d.category_id===m?.category_id&&d.match_date===m?.match_date);
  const statusForMatch = (m,id) => {
    const day=dayForMatch(m);
    const group=groupForCategory(m?.category_id);
    const shared=day&&matchDayAttendance.find(a=>a.player_id===id&&a.group_key===group&&a.match_title===day.title&&a.match_date===day.match_date);
    if(shared)return shared.status;
    return attendance.find(a=>a.match_id===m?.id&&a.player_id===id)?.status;
  };
  const attendanceForMatch = attendance.filter(a=>a.match_id===chosenMatch);
  const statusOf = id => statusForMatch(selectedMatch,id);
  const selectedPublicPlayer = players.find(p=>playerId(p)===chosenPlayer);
  const selectedPublicCategories = selectedPublicPlayer ? playerCategoryIds(selectedPublicPlayer) : [];
  const publicHasSeniors = selectedPublicCategories.some(id=>normalizedCategory(id).includes("senior"));
  const publicHasShared = selectedPublicCategories.some(id=>normalizedCategory(id).includes("jeun")||normalizedCategory(id).includes("fémin")||normalizedCategory(id).includes("femin"));
  const publicDays = playerGroup==="seniors"
    ? matchDays.filter(d=>normalizedCategory(d.category_id).includes("senior"))
    : playerGroup==="shared"
      ? matchDays.filter(d=>normalizedCategory(d.category_id).includes("jeun"))
      : [];
  const selectedPublicDay = publicDays.find(d=>d.id===playerMatchDayId);
  const matchPlayers = players
    .filter(p=>selectedMatch?.category_id&&playerCategoryIds(p).includes(selectedMatch.category_id))
    .sort((a,b)=>playerName(a).localeCompare(playerName(b),"fr"));
  const presentPlayers = matchPlayers.filter(p=>statusOf(playerId(p))==="present");
  const unansweredPlayers = matchPlayers.filter(p=>!statusOf(playerId(p)));
  const absentPlayers = matchPlayers.filter(p=>statusOf(playerId(p))==="absent");

  React.useEffect(()=>{
    let cancelled=false;
    async function checkBurns(){
      if(tab!=="admin" || !session || adminSection!=="compositions" || !selectedMatch?.team_id || !selectedMatch?.match_date || compositionPlayerIds.length===0){
        setBurnWarnings([]);
        setBurnChecking(false);
        return;
      }
      setBurnChecking(true);
      setBurnWarnings([]);
      try{
        const results=await Promise.all(compositionPlayerIds.map(async id=>{
          const {data,error:rpcError}=await supabase.rpc("check_player_burn",{
            p_player_id:id,
            p_team_id:selectedMatch.team_id,
            p_match_date:selectedMatch.match_date,
            p_match_id:chosenMatch
          });
          if(rpcError)throw rpcError;
          const result=Array.isArray(data)?data[0]:data;
          return result?.burn_warning?{
            playerId:id,
            name:players.find(p=>playerId(p)===id)?playerName(players.find(p=>playerId(p)===id)):"Joueur",
            higherMatches:Number(result.higher_matches||0),
            message:result.warning_message
          }:null;
        }));
        if(!cancelled)setBurnWarnings(results.filter(Boolean));
      }catch(e){
        if(!cancelled)setError("Impossible de vérifier le brûlage : "+(e.message||"erreur inconnue"));
      }finally{
        if(!cancelled)setBurnChecking(false);
      }
    }
    checkBurns();
    return ()=>{cancelled=true;};
  },[tab,session,adminSection,chosenMatch,selectedMatch?.team_id,selectedMatch?.match_date,compositionPlayerIds,players]);

  async function loadComposition(matchId=chosenMatch){
    if(!session || !matchId)return;
    const match=matches.find(m=>m.id===matchId);
    if(!match?.team_id){setCurrentComposition(null);setCompositionPlayerIds([]);setCompositionNotes("");return;}
    setCompositionLoading(true);setError("");
    try{
      const {data: rows,error:e}=await supabase.from("compositions").select("*").eq("match_id",matchId).eq("team_id",match.team_id).order("version",{ascending:false});
      if(e)throw e;
      const draft=(rows||[]).find(c=>c.status==="draft");
      const chosen=draft || (rows||[]).find(c=>c.status==="published") || null;
      setCurrentComposition(chosen);
      if(chosen){
        const {data: cp,error:cpError}=await supabase.from("composition_players").select("player_id, position").eq("composition_id",chosen.id).order("position");
        if(cpError)throw cpError;
        setCompositionPlayerIds((cp||[]).map(x=>x.player_id));
        setCompositionNotes(chosen.notes||"");
      }else{setCompositionPlayerIds([]);setCompositionNotes("");}
    }catch(e){setError(e.message||"Impossible de charger la composition.");}
    finally{setCompositionLoading(false);}
  }

  React.useEffect(()=>{
    if(tab==="admin" && session && adminSection==="compositions" && chosenMatch){loadComposition(chosenMatch);}
  },[tab,session,adminSection,chosenMatch,matches]);

  function toggleCompositionPlayer(id){
    setCompositionPlayerIds(ids=>ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);
  }
  function moveCompositionPlayer(id,direction){
    setCompositionPlayerIds(ids=>{
      const index=ids.indexOf(id), next=index+direction;
      if(index<0||next<0||next>=ids.length)return ids;
      const copy=[...ids];[copy[index],copy[next]]=[copy[next],copy[index]];return copy;
    });
  }

  async function saveComposition(publish=false){
    if(!selectedMatch?.team_id){setError("La rencontre choisie n'a pas d'équipe associée.");return;}
    if(compositionPlayerIds.length===0){setError("Sélectionne au moins un joueur pour composer l'équipe.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      let composition=currentComposition;
      if(!composition){
        const {data: versions,error:versionError}=await supabase.from("compositions").select("version").eq("match_id",chosenMatch).eq("team_id",selectedMatch.team_id).order("version",{ascending:false}).limit(1);
        if(versionError)throw versionError;
        const nextVersion=(versions?.[0]?.version||0)+1;
        const {data:created,error:createError}=await supabase.from("compositions").insert({match_id:chosenMatch,team_id:selectedMatch.team_id,version:nextVersion,status:"draft",notes:compositionNotes.trim()||null}).select().single();
        if(createError)throw createError;
        composition=created;
      }else{
        // Une composition publiée est repassée en brouillon avant modification.
        // On archive ses anciens enregistrements de brûlage : seule la composition
        // finalement republiée doit compter pour cette rencontre.
        if(composition.status==="published"){
          const {error:archiveError}=await supabase.from("burn_match_records")
            .update({archived_at:new Date().toISOString()})
            .eq("match_id",chosenMatch)
            .is("archived_at",null);
          if(archiveError)throw archiveError;
          const {error:draftError}=await supabase.from("compositions")
            .update({status:"draft"})
            .eq("id",composition.id);
          if(draftError)throw draftError;
          composition={...composition,status:"draft"};
          setCurrentComposition(composition);
        }
        const {error:updateError}=await supabase.from("compositions").update({notes:compositionNotes.trim()||null}).eq("id",composition.id);
        if(updateError)throw updateError;
        const {error:deletePlayersError}=await supabase.from("composition_players").delete().eq("composition_id",composition.id);
        if(deletePlayersError)throw deletePlayersError;
      }
      const rows=compositionPlayerIds.map((player_id,index)=>({composition_id:composition.id,player_id,position:index+1}));
      const {error:insertError}=await supabase.from("composition_players").insert(rows);
      if(insertError)throw insertError;
      if(publish){
        const {error:publishError}=await supabase.from("compositions").update({status:"published",published_at:new Date().toISOString()}).eq("id",composition.id);
        if(publishError)throw publishError;
        setNotice("Composition publiée. Les joueurs peuvent maintenant la consulter.");
      }else setNotice("Brouillon de composition enregistré.");
      await loadComposition(chosenMatch);
      await load();
    }catch(e){setError(e.message||"Erreur lors de l'enregistrement de la composition.");}
    finally{setBusy(false);}
  }

  async function submitAttendance(value){
    if(!chosenPlayer||!playerGroup||!selectedPublicDay){setError("Choisis ton nom, ta catégorie et ta journée.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      const {data,error:e}=await supabase.rpc("submit_match_day_attendance",{
        p_player_id:chosenPlayer,p_group_key:playerGroup,p_match_title:selectedPublicDay.title,
        p_match_date:selectedPublicDay.match_date,p_status:value
      });
      if(e)throw e;
      if(data?.success===false)throw new Error(data.message||"Réponse non enregistrée.");
      setStatus(value);
      setNotice(`Ta réponse « ${value==="present"?"Présent":"Absent"} » est enregistrée pour toute la journée.`);
      await load();
    }catch(e){setError(e.message||"Erreur lors de l'enregistrement.");}
    finally{setBusy(false);}
  }

  async function signIn(e){
    e.preventDefault();setBusy(true);setError("");
    const {error:e2}=await supabase.auth.signInWithPassword({email,password});
    if(e2)setError(e2.message);else{setPassword("");setNotice("Connexion administrateur réussie.");}
    setBusy(false);
  }
  async function signOut(){await supabase.auth.signOut();setTab("public");setAttendance([]);}

  async function addPlayer(e){
    e.preventDefault();if(!newPlayer.trim())return;
    setBusy(true);const {error:e2}=await supabase.from("players").insert({name:newPlayer.trim(),active:true});
    if(e2)setError(e2.message);else{setNewPlayer("");setNotice("Joueur ajouté.");await load();}
    setBusy(false);
  }

  async function savePlayerName(player){
    const id=playerId(player);
    const name=playerNameDraft.trim();
    if(!name){setError("Le nom du joueur ne peut pas être vide.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      const {error:updateError}=await supabase.from("players").update({name}).eq("id",id);
      if(updateError)throw updateError;
      setEditingPlayerId(null);setPlayerNameDraft("");
      setNotice(`Nom du joueur mis à jour : ${name}.`);
      await load();
    }catch(e){setError(e.message||"Impossible de modifier le nom du joueur.");}
    finally{setBusy(false);}
  }

  async function archivePlayer(player){
    const id=playerId(player);
    const name=playerName(player);
    const confirmed=window.confirm(`Retirer ${name} de l'effectif actif ? Son historique et ses anciens brûlages seront conservés.`);
    if(!confirmed)return;
    setBusy(true);setError("");setNotice("");
    try{
      const {error:archiveError}=await supabase.from("players").update({active:false}).eq("id",id);
      if(archiveError)throw archiveError;
      setNotice(`${name} a été retiré de l'effectif. Son historique est conservé.`);
      if(chosenPlayer===id)setChosenPlayer("");
      await load();
    }catch(error){setError(error.message||"Impossible de retirer ce joueur de l'effectif.");}
    finally{setBusy(false);}
  }
  async function savePlayerCategories(player){
    const id=playerId(player);
    const selected=playerCategoryDrafts[id]??playerCategoryIds(player);
    if(!selected.length){setError("Choisis au moins un groupe autorisé pour ce joueur.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      const {error:deleteError}=await supabase.from("player_categories").delete().eq("player_id",id);
      if(deleteError)throw deleteError;
      const rows=selected.map(category_id=>({player_id:id,category_id}));
      const {error:insertError}=await supabase.from("player_categories").insert(rows);
      if(insertError)throw insertError;
      setNotice(`Groupes autorisés mis à jour pour ${playerName(player)}.`);
      setPlayerCategoryDrafts(current=>{const next={...current};delete next[id];return next;});
      await load();
    }catch(e){setError(e.message||"Impossible d'enregistrer les groupes autorisés.");}
    finally{setBusy(false);}
  }

  async function addCategory(e){
    e.preventDefault();if(!newCategory.trim())return;
    setBusy(true);const {error:e2}=await supabase.from("categories").insert({name:newCategory.trim(),match_day:""});
    if(e2)setError(e2.message);else{setNewCategory("");setNotice("Catégorie ajoutée.");await load();}
    setBusy(false);
  }
  async function addTeam(e){
    e.preventDefault();
    if(!newTeam.trim() || !newTeamCategory || !newTeamRank)return;
    setBusy(true);setError("");setNotice("");
    try{
      const {error:e2}=await supabase.from("teams").insert({
        name:newTeam.trim(),
        category_id:newTeamCategory,
        division_rank:Number(newTeamRank),
        active:true
      });
      if(e2)throw e2;
      setNewTeam("");setNewTeamCategory("");setNewTeamRank("1");
      setNotice("Équipe ajoutée.");await load();
    }catch(e2){setError(e2.message||"Impossible d'ajouter l'équipe.");}
    finally{setBusy(false);}
  }

  async function saveTeam(team){
    const edit=teamEdits[team.id]||{name:team.name,division_rank:String(team.division_rank||1)};
    if(!edit.name?.trim() || !Number(edit.division_rank) || Number(edit.division_rank)<1){setError("Indique un nom et un rang de division valide.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      const {error:e2}=await supabase.from("teams").update({name:edit.name.trim(),division_rank:Number(edit.division_rank)}).eq("id",team.id);
      if(e2)throw e2;
      setNotice("Équipe modifiée. Les anciennes rencontres conservent leur division.");
      setTeamEdits(current=>{const copy={...current};delete copy[team.id];return copy;});
      await load();
    }catch(e2){setError(e2.message||"Impossible de modifier l'équipe.");}
    finally{setBusy(false);}
  }

  async function setTeamActive(team,active){
    const action=active?"réactiver":"archiver";
    if(!window.confirm(`Veux-tu vraiment ${action} l'équipe ${team.name} ? Son historique sera conservé.`))return;
    setBusy(true);setError("");setNotice("");
    try{
      const {error:e2}=await supabase.from("teams").update({active}).eq("id",team.id);
      if(e2)throw e2;
      setNotice(active?"Équipe réactivée.":"Équipe archivée. Son historique est conservé.");
      await load();
    }catch(e2){setError(e2.message||"Impossible de modifier le statut de l'équipe.");}
    finally{setBusy(false);}
  }
  
  async function addMatchDay(e){
    e.preventDefault();
    if(!newMatchDay.match_date){setError("Choisis une date pour cette journée.");return;}
    setBusy(true);setError("");setNotice("");
    try{
      const normalized=name=>(name||"").toLocaleLowerCase("fr");
      const youth=categories.find(c=>normalized(c.name).includes("jeun"));
      const women=categories.find(c=>normalized(c.name).includes("fémin")||normalized(c.name).includes("femin"));
      const seniors=categories.find(c=>normalized(c.name).includes("senior"));
      let targets=[];
      if(newMatchDay.group==="shared"){
        if(!youth||!women)throw new Error("Impossible de retrouver les catégories Jeunes et Féminines.");
        targets=[youth,women];
      }else{
        if(!seniors)throw new Error("Impossible de retrouver la catégorie Seniors.");
        targets=[seniors];
      }
      const rows=targets.filter(c=>!matchDays.some(d=>d.category_id===c.id&&d.title===newMatchDay.title));
      if(rows.length!==targets.length)throw new Error("Cette journée existe déjà dans l'un des calendriers. Choisis un autre numéro ou modifie la date existante.");
      const {data,error:e2}=await supabase.from("match_days").insert(rows.map(c=>({category_id:c.id,match_date:newMatchDay.match_date,title:newMatchDay.title,notes:null}))).select();
      if(e2)throw e2;
      setMatchDays(current=>[...current,...(data||[])]);
      setNotice(newMatchDay.group==="shared"?`${newMatchDay.title} ajoutée aux calendriers Jeunes et Féminines.`:`${newMatchDay.title} ajoutée au calendrier Seniors.`);
      setNewMatchDay(v=>({...v,title:`J${Math.max(1,Number((v.title||"J0").replace(/\D/g,""))+1)}`,match_date:""}));
      await load();
    }catch(e2){setError(e2.message||"Impossible de programmer cette journée.");}
    finally{setBusy(false);}
  }

  async function deleteMatchDay(day) {
    const normalized = value => (value || "").toLocaleLowerCase("fr");
    const categoryName = id => categories.find(c => c.id === id)?.name || "";
    const isShared = normalized(categoryName(day.category_id)).includes("jeun") ||
      normalized(categoryName(day.category_id)).includes("fémin") ||
      normalized(categoryName(day.category_id)).includes("femin");
    const pairedDays = matchDays.filter(d => d.title === day.title && d.match_date === day.match_date &&
      (isShared
        ? (normalized(categoryName(d.category_id)).includes("jeun") || normalized(categoryName(d.category_id)).includes("fémin") || normalized(categoryName(d.category_id)).includes("femin"))
        : d.category_id === day.category_id));
    const ids = pairedDays.map(d => d.id);
    if (!ids.length) return;

    setBusy(true); setError(""); setNotice("");
    try {
      const { data: linkedMatches, error: checkError } = await supabase
        .from("matches").select("id").in("match_day_id", ids);
      if (checkError) throw checkError;
      if ((linkedMatches || []).length) {
        throw new Error("Cette date contient déjà une ou plusieurs rencontres. Supprime d'abord ces rencontres dans la rubrique Rencontres programmées, puis tu pourras supprimer la date. L'historique des brûlages est ainsi protégé.");
      }

      const label = `${day.title || "Journée"} du ${new Date(day.match_date + "T12:00:00").toLocaleDateString("fr-FR")}`;
      if (!window.confirm(`Supprimer ${label}${isShared ? " des calendriers Jeunes et Féminines" : " du calendrier"} ? Les réponses de disponibilité associées à cette date seront également supprimées.`)) return;

      const { error: dayError } = await supabase.from("match_days").delete().in("id", ids);
      if (dayError) throw dayError;
      const { error: responseError } = await supabase.from("match_day_attendance").delete()
        .eq("group_key", isShared ? "shared" : "seniors")
        .eq("match_title", day.title).eq("match_date", day.match_date);
      if (responseError) throw responseError;

      setNotice("Date supprimée du calendrier.");
      await load();
    } catch (e) {
      setError(e.message || "Impossible de supprimer cette date.");
    } finally { setBusy(false); }
  }

  async function addMatch(e) {
    e.preventDefault();
    setBusy(true);setError("");setNotice("");
    try {
      const {data:team,error:teamError}=await supabase.from("teams").select("id, category_id").eq("id",newMatch.team_id).single();
      if(teamError)throw teamError;
      const day=matchDays.find(d=>d.id===newMatch.match_day_id&&d.category_id===team.category_id);
      if(!day)throw new Error("Choisis une journée du calendrier correspondant à cette équipe.");
      const {error:matchError}=await supabase.from("matches").insert({
        team_id:team.id,category_id:team.category_id,match_day_id:day.id,opponent:newMatch.opponent.trim(),
        match_date:day.match_date,match_time:newMatch.match_time||null,is_home:newMatch.is_home,status:"scheduled"
      });
      if(matchError)throw matchError;
      setNewMatch({team_id:"",match_day_id:"",opponent:"",match_time:"",is_home:true});
      setNotice("Rencontre créée et rattachée au calendrier.");
      await load();
    }catch(error){setError(error.message||"Erreur lors de la création du match.");}
    finally{setBusy(false);}
  }

  async function resetBurnRecords({categoryId=null,playerId=null}={}){
    const scope=playerId
      ? `ce joueur dans le groupe sélectionné`
      : categoryId
        ? `tous les joueurs du groupe ${categories.find(c=>c.id===categoryId)?.name||"sélectionné"}`
        : "tous les joueurs et tous les groupes";
    if(!window.confirm(`Confirmer la remise à zéro de ${scope} ? Les anciennes rencontres seront archivées et resteront consultables dans l'historique.`))return;
    setBusy(true);setError("");setNotice("");
    try{
      let query=supabase.from("burn_match_records").update({archived_at:new Date().toISOString()}).is("archived_at",null);
      if(categoryId)query=query.eq("category_id",categoryId);
      if(playerId)query=query.eq("player_id",playerId);
      const {error:e}=await query;
      if(e)throw e;
      setNotice("Remise à zéro effectuée. L'historique a été conservé.");
      await load();
    }catch(e){setError(e.message||"Impossible de remettre les brûlages à zéro.");}
    finally{setBusy(false);}
  }

  async function deleteMatch(matchId) {
    const confirmed = window.confirm(
      "Veux-tu vraiment supprimer cette rencontre ? Les réponses et compositions associées seront également supprimées."
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const { error: deleteError } = await supabase
        .from("matches")
        .delete()
        .eq("id", matchId);

      if (deleteError) throw deleteError;

      setNotice("Rencontre supprimée.");
      if (chosenMatch === matchId) {
        setChosenMatch("");
        setStatus("");
      }
      await load();
    } catch (error) {
      setError(error.message || "Erreur lors de la suppression.");
    } finally {
      setBusy(false);
    }
  }


  if(!supabase)return <main className="shell"><section className="panel"><h1>ASTT ST PERE COMPO</h1><p className="error">{error}</p><p>Le site attend sa configuration Supabase.</p></section></main>;
  return <div className="app">
    <header><div className="brand"><div className="logo">TT</div><div><h1>ASTT ST PERE COMPO</h1><p>Gestion des présences et compositions</p></div></div><div className="header-actions"><button className="ghost" onClick={load}><RefreshCw size={16}/> Actualiser</button>{session?<button className="ghost" onClick={signOut}><LogOut size={16}/> Déconnexion</button>:null}</div></header>
    <nav><button className={tab==="public"?"active":""} onClick={()=>setTab("public")}><Users size={16}/> Espace joueurs</button><button className={tab==="admin"?"active":""} onClick={()=>setTab("admin")}><ShieldCheck size={16}/> Responsable</button></nav>
    <main className="shell">
      {error&&<div className="alert error"><AlertCircle size={18}/>{error}</div>}
      {notice&&<div className="alert success"><CheckCircle2 size={18}/>{notice}</div>}
      {loading?<section className="panel">Chargement des données du club…</section>:null}
      {tab==="public"&&<section className="panel narrow">
        <div className="eyebrow">Déclaration de disponibilité</div>
        <h2>Présence ou absence</h2>
        <p className="muted">Indique ton nom, choisis le groupe et la journée, puis réponds une seule fois pour toute la journée.</p>
        <label>1. Ton nom<select value={chosenPlayer} onChange={e=>{setChosenPlayer(e.target.value);setPlayerGroup("");setPlayerMatchDayId("");setStatus("");}}><option value="">Choisir ton nom…</option>{players.filter(p=>p.active!==false).sort((a,b)=>playerName(a).localeCompare(playerName(b),"fr")).map(p=><option key={playerId(p)} value={playerId(p)}>{playerName(p)}</option>)}</select></label>
        {chosenPlayer&&<>
          <label>2. Ta catégorie<select value={playerGroup} onChange={e=>{setPlayerGroup(e.target.value);setPlayerMatchDayId("");setStatus("");}}><option value="">Choisir une catégorie…</option>{publicHasSeniors&&<option value="seniors">Seniors</option>}{publicHasShared&&<option value="shared">Féminines / Jeunes</option>}</select></label>
          {!publicHasSeniors&&!publicHasShared&&<p className="hint">Aucune catégorie n'est associée à ton profil. Contacte le responsable du club.</p>}
        </>}
        {playerGroup&&<label>3. La journée<select value={playerMatchDayId} onChange={e=>{setPlayerMatchDayId(e.target.value);setStatus("");}}><option value="">Choisir une journée…</option>{publicDays.sort((a,b)=>a.match_date.localeCompare(b.match_date)).map(d=><option key={d.id} value={d.id}>{d.title||"Journée"} · {new Date(d.match_date+"T12:00:00").toLocaleDateString("fr-FR")}</option>)}</select></label>}
        {playerGroup&&publicDays.length===0&&<p className="hint">Aucune journée n'est encore programmée pour cette catégorie.</p>}
        {selectedPublicDay&&<>
          <div className="match-info"><b>{selectedPublicDay.title||"Journée"}</b><span>{new Date(selectedPublicDay.match_date+"T12:00:00").toLocaleDateString("fr-FR")} · {playerGroup==="seniors"?"Toute la journée Seniors":"Journée commune Féminines / Jeunes"}</span></div>
          <div className="choice-row"><button disabled={busy} className="present" onClick={()=>submitAttendance("present")}><CheckCircle2/> Présent</button><button disabled={busy} className="absent" onClick={()=>submitAttendance("absent")}><XCircle/> Absent</button></div>
          <p className="hint">Une seule réponse suffit, même si plusieurs équipes jouent. Tu peux modifier ta réponse en revenant ici.</p>
        </>}
      </section>}
      {tab==="public"&&<section className="panel" style={{padding:24}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <h2 style={{marginBottom:6}}>Les compositions du club</h2>
          <p className="muted" style={{margin:0}}>Compositions publiées pour les prochaines rencontres</p>
        </div>
        {(["Seniors","Féminines","Jeunes"].map(name=>categories.find(c=>(c.name||"").toLowerCase()===name.toLowerCase())).filter(Boolean)).map((category,categoryIndex)=>{
          const categoryTeams=teams.filter(t=>t.active!==false&&t.category_id===category.id).sort((a,b)=>(a.division_rank||99)-(b.division_rank||99));
          const tint=categoryIndex===0?{bg:"#e8f0ff",fg:"#174b91"}:categoryIndex===1?{bg:"#f9e8fb",fg:"#812b82"}:{bg:"#e4f6ed",fg:"#167447"};
          return <section key={category.id} style={{marginBottom:24,border:"1px solid #e1e8f0",borderRadius:18,overflow:"hidden",background:"#fff"}}>
            <div style={{background:tint.bg,color:tint.fg,padding:"13px 18px",fontWeight:800,fontSize:20}}>{category.name} <span style={{fontWeight:500,fontSize:14}}>({categoryTeams.length} {categoryTeams.length>1?"équipes":"équipe"})</span></div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,290px),1fr))",gap:12,padding:12}}>
              {categoryTeams.map(team=>{
                const teamMatches=upcomingMatches.filter(m=>m.team_id===team.id);
                if(teamMatches.length===0)return <article key={team.id} style={{border:"1px solid #dce3eb",borderRadius:14,padding:16,background:"#fbfcfe"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}><strong style={{background:"#123d70",color:"white",borderRadius:9,padding:"6px 13px"}}>{team.name}</strong><span style={{fontSize:12,color:"#64748b"}}>Aucune rencontre</span></div>
                  <p className="muted" style={{margin:"14px 0 0"}}>Aucune rencontre programmée pour cette équipe.</p>
                </article>;
                return teamMatches.map(m=>{
                  const composition=publishedCompositions.find(c=>c.match_id===m.id&&c.team_id===team.id);
                  const ids=(composition?.composition_players||[]).slice().sort((a,b)=>(a.position||0)-(b.position||0));
                  return <article key={`${team.id}-${m.id}`} style={{border:`1.5px solid ${composition?"#16a34a":"#cbd5e1"}`,borderRadius:14,padding:16,background:"#fff",boxShadow:"0 2px 8px rgba(15,35,60,.05)"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                      <strong style={{background:"#123d70",color:"white",borderRadius:9,padding:"6px 13px"}}>{m.division_name||team.name}</strong>
                      <span style={{background:composition?"#dcfce7":"#fef3c7",color:composition?"#166534":"#92400e",borderRadius:20,padding:"6px 10px",fontWeight:700,fontSize:12}}>{composition?"✓ Publiée":"◷ En attente"}</span>
                    </div>
                    <h3 style={{margin:"12px 0 8px",fontSize:19}}>vs {m.opponent}</h3>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",marginBottom:8}}>
                      <span style={{background:m.is_home===false?"#ffe4e6":"#dcfce7",color:m.is_home===false?"#9f1239":"#166534",borderRadius:18,padding:"6px 10px",fontWeight:700,fontSize:13}}>{m.is_home===false?"📍 À l'extérieur":"⌂ À domicile"}</span>
                      <span style={{fontSize:13,color:"#334155"}}>▦ {new Date(m.match_date+"T12:00:00").toLocaleDateString("fr-FR")}{m.match_time?` · ${m.match_time.slice(0,5)}`:""}</span>
                    </div>
                    {m.is_home===false&&m.address&&<p style={{fontSize:13,color:"#475569",margin:"4px 0 10px"}}>📍 {m.address}</p>}
                    {composition?<><div style={{borderTop:"1px solid #e2e8f0",paddingTop:10,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(115px,1fr))",gap:"5px 12px"}}>{ids.map((entry,i)=>{const player=players.find(p=>playerId(p)===entry.player_id);return <div key={entry.player_id} style={{fontSize:14}}><strong>{i+1}.</strong> {player?playerName(player):"Joueur"}</div>})}</div>{composition.notes&&<div style={{marginTop:12,padding:10,borderRadius:9,background:"#f1f5f9",fontSize:13}}><strong>Commentaire de l'équipe :</strong><div>{composition.notes}</div></div>}</>:<div style={{marginTop:12,padding:14,borderRadius:10,background:"#f1f5f9",color:"#475569",fontSize:14}}>ⓘ Composition pas encore publiée.</div>}
                  </article>;
                });
              })}
              {categoryTeams.length===0&&<p className="muted" style={{padding:8}}>Aucune équipe active dans cette catégorie.</p>}
            </div>
          </section>;
        })}
      </section>}
      {tab==="admin"&&!session&&<section className="panel narrow"><div className="eyebrow">Accès sécurisé</div><h2>Espace responsable</h2><p className="muted">Connecte-toi avec ton compte administrateur Supabase.</p><form onSubmit={signIn}><label>Adresse e-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="adresse@email.fr"/></label><label>Mot de passe<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="primary full" disabled={busy}>Se connecter</button></form></section>}
      {tab==="admin"&&session&&<>
        {adminSection==="home" ? (
          <>
            <section className="panel">
              <div className="section-title" style={{alignItems:"center",gap:12,flexWrap:"wrap"}}>
                <div><div className="eyebrow">Administration</div><h2>Tableau de bord des rencontres</h2><p className="muted">Vue d'ensemble des prochaines rencontres et de l'état des compositions.</p></div>
                <span className="connected">Connecté : {session.user.email}</span>
              </div>
              {(()=>{
                const today=new Date().toISOString().slice(0,10);
                const upcoming=matches.filter(m=>m.match_date>=today).filter(m=>dashboardCategory==="all"||teams.find(t=>t.id===m.team_id)?.category_id===dashboardCategory).sort((a,b)=>a.match_date.localeCompare(b.match_date));
                const summaries=upcoming.map(m=>{
                  const team=teams.find(t=>t.id===m.team_id);
                  const roster=players.filter(p=>playerCategoryIds(p).includes(team?.category_id));
                  const replies=roster.map(p=>statusForMatch(m,playerId(p))).filter(Boolean);
                  const present=replies.filter(a=>a==="present").length;
                  const absent=replies.filter(a=>a==="absent").length;
                  const unanswered=Math.max(0,roster.length-present-absent);
                  const comps=compositionStatuses.filter(c=>c.match_id===m.id&&c.team_id===m.team_id);
                  const comp=comps.find(c=>c.status==="published")||comps.find(c=>c.status==="draft");
                  return {match:m,team,category:categories.find(c=>c.id===team?.category_id),present,absent,unanswered,composition:comp?.status||"none"};
                });
                const totals=summaries.reduce((a,x)=>({present:a.present+x.present,absent:a.absent+x.absent,unanswered:a.unanswered+x.unanswered}),{present:0,absent:0,unanswered:0});
                const statStyle={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:12,margin:"20px 0"};
                const cardStyle={borderRadius:14,padding:"16px 18px",background:"#f1f6fc",border:"1px solid #dce7f5"};
                const pill=(bg,color)=>({display:"inline-block",padding:"5px 10px",borderRadius:18,background:bg,color,fontWeight:700,fontSize:13,whiteSpace:"nowrap"});
                return <>
                  <div style={statStyle}>
                    <div style={{...cardStyle,background:"#eaf3ff"}}><div className="muted">Prochaines rencontres</div><strong style={{fontSize:30}}>{upcoming.length}</strong></div>
                    <div style={{...cardStyle,background:"#e8f8ee"}}><div style={{color:"#176b37"}}>Présences confirmées</div><strong style={{fontSize:30}}>{totals.present}</strong></div>
                    <div style={{...cardStyle,background:"#fff0f0"}}><div style={{color:"#a32626"}}>Absences</div><strong style={{fontSize:30}}>{totals.absent}</strong></div>
                    <div style={{...cardStyle,background:"#fff6df"}}><div style={{color:"#8a5700"}}>Sans réponse</div><strong style={{fontSize:30}}>{totals.unanswered}</strong></div>
                  </div>
                  <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
                    <button className={dashboardCategory==="all"?"primary":"ghost"} onClick={()=>setDashboardCategory("all")}>Toutes les équipes</button>
                    {categories.map(c=><button key={c.id} className={dashboardCategory===c.id?"primary":"ghost"} onClick={()=>setDashboardCategory(c.id)}>{c.name}</button>)}
                  </div>
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",minWidth:760}}>
                      <thead><tr style={{background:"#17324f",color:"white",textAlign:"left"}}>{["Date","Équipe","Adversaire","Présences","Absences","Sans réponse","Composition","Action"].map(h=><th key={h} style={{padding:"12px 10px",fontSize:13}}>{h}</th>)}</tr></thead>
                      <tbody>{summaries.length===0?<tr><td colSpan="8" style={{padding:20,textAlign:"center"}}>Aucune rencontre à venir pour ce filtre.</td></tr>:summaries.map(x=><tr key={x.match.id} style={{borderBottom:"1px solid #e3eaf1"}}>
                        <td style={{padding:"12px 10px",whiteSpace:"nowrap"}}>{new Date(x.match.match_date+"T12:00:00").toLocaleDateString("fr-FR")}{x.match.match_time?` · ${x.match.match_time}`:""}</td>
                        <td style={{padding:"12px 10px"}}><b>{x.team?.name||"Équipe"}</b><div className="muted" style={{fontSize:12}}>{x.category?.name||""}</div></td>
                        <td style={{padding:"12px 10px"}}>{x.match.opponent}</td>
                        <td style={{padding:"12px 10px"}}><span style={pill("#e1f7e9","#176b37")}>{x.present}</span></td>
                        <td style={{padding:"12px 10px"}}><span style={pill("#ffe5e5","#a32626")}>{x.absent}</span></td>
                        <td style={{padding:"12px 10px"}}><span style={pill("#fff0cf","#805000")}>{x.unanswered}</span></td>
                        <td style={{padding:"12px 10px"}}><span style={x.composition==="published"?pill("#e1f7e9","#176b37"):x.composition==="draft"?pill("#e5efff","#174b91"):pill("#edf0f3","#45515f")}>{x.composition==="published"?"Publiée":x.composition==="draft"?"Brouillon":"À préparer"}</span></td>
                        <td style={{padding:"12px 10px"}}><button className="ghost" onClick={()=>{setChosenMatch(x.match.id);setAdminSection("compositions");}}>Préparer</button></td>
                      </tr>)}</tbody>
                    </table>
                  </div>
                </>;
              })()}
            </section>
            <section className="panel">
              <h3>Accès rapides</h3>
              <div className="admin-cards">
                <button className="admin-card" onClick={()=>setAdminSection("players")}><Users size={26}/><b>Joueurs</b><span>Consulter et ajouter les joueurs</span></button>
                <button className="admin-card" onClick={()=>setAdminSection("matches")}><CalendarDays size={26}/><b>Rencontres</b><span>Ajouter et supprimer les matchs</span></button>
                <button className="admin-card" onClick={()=>setAdminSection("attendance")}><ClipboardList size={26}/><b>Présences</b><span>Voir les réponses des joueurs</span></button>
                <button className="admin-card" onClick={()=>setAdminSection("teams")}><ShieldCheck size={26}/><b>Équipes</b><span>Consulter les équipes du club</span></button>
                <button className="admin-card" onClick={()=>setAdminSection("compositions")}><Users size={26}/><b>Compositions</b><span>Préparer les compositions</span></button>
                <button className="admin-card" onClick={()=>setAdminSection("burns")}><RefreshCw size={26}/><b>Brûlages et historique</b><span>Remises à zéro et archives</span></button>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="panel admin-section-heading">
              <button className="ghost admin-back" onClick={()=>setAdminSection("home")}>← Retour aux rubriques</button>
              <div className="eyebrow">Administration du club</div>
              <h2>{({players:"Joueurs",matches:"Rencontres",attendance:"Présences",teams:"Équipes",compositions:"Compositions",burns:"Brûlages et historique"})[adminSection]}</h2>
            </section>
            {adminSection==="players"&&<>
              <section className="panel">
                <h3><Users size={18}/> Ajouter un joueur</h3>
                <form className="inline-form" onSubmit={addPlayer}><input value={newPlayer} onChange={e=>setNewPlayer(e.target.value)} placeholder="Prénom du joueur"/><button className="primary" disabled={busy}><Plus size={16}/> Ajouter</button></form>
              </section>
              <section className="panel">
                <h3>Effectif du club ({players.filter(p=>p.active!==false).length})</h3>
                <div className="attendance-list">{players.filter(p=>p.active!==false).map((p,i)=>{
                  const id=playerId(p);
                  const selected=playerCategoryDrafts[id]??playerCategoryIds(p);
                  return <div className="person" key={id||i} style={{display:"block"}}>
                    <div className="person" style={{padding:0,border:0,flexWrap:"wrap"}}>
                      {editingPlayerId===id ? <input aria-label="Nom du joueur" value={playerNameDraft} onChange={e=>setPlayerNameDraft(e.target.value)} /> : <b>{playerName(p)}</b>}
                      <span style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                        {editingPlayerId===id ? <>
                          <button type="button" className="primary" disabled={busy||!playerNameDraft.trim()} onClick={()=>savePlayerName(p)}>Enregistrer le nom</button>
                          <button type="button" className="ghost" disabled={busy} onClick={()=>{setEditingPlayerId(null);setPlayerNameDraft("");}}>Annuler</button>
                        </> : <button type="button" className="ghost" disabled={busy} onClick={()=>{setEditingPlayerId(id);setPlayerNameDraft(playerName(p));}}>Modifier</button>}
                        <button type="button" className="absent" disabled={busy} onClick={()=>archivePlayer(p)}>Retirer de l'effectif</button>
                      </span>
                    </div>
                    <div className="choice-row" style={{justifyContent:"flex-start",flexWrap:"wrap",marginTop:10}}>
                      {categories.map(c=><label key={c.id} style={{display:"inline-flex",alignItems:"center",gap:6}}><input type="checkbox" checked={selected.includes(c.id)} onChange={e=>setPlayerCategoryDrafts(current=>({...current,[id]:e.target.checked?[...selected,c.id]:selected.filter(x=>x!==c.id)}))}/>{c.name}</label>)}
                    </div>
                    <button type="button" className="primary" disabled={busy||!playerCategoryDrafts[id]} onClick={()=>savePlayerCategories(p)}>Enregistrer les catégories</button>
                  </div>;
                })}</div>
                <p className="hint">Coche tous les groupes dans lesquels le joueur est autorisé à jouer. Un joueur peut appartenir à plusieurs groupes. Ses anciennes présences, compositions et données de brûlage sont conservées.</p>
              </section>
            </>}
            {adminSection==="matches"&&<>
              <section className="panel">
                <h3><CalendarDays size={18}/> Programmer les dates de la saison</h3>
                <p className="muted">Renseigne les journées à l'avance. Jeunes et Féminines partagent une seule saisie de date, mais restent affichés dans deux calendriers distincts.</p>
                <form onSubmit={addMatchDay}><div className="form-grid">
                  <label>Calendrier<select value={newMatchDay.group} onChange={e=>setNewMatchDay(v=>({...v,group:e.target.value}))}><option value="shared">Jeunes + Féminines (date commune)</option><option value="seniors">Seniors</option></select></label>
                  <label>Journée<input required value={newMatchDay.title} onChange={e=>setNewMatchDay(v=>({...v,title:e.target.value.toUpperCase()}))} placeholder="J1"/></label>
                  <label>Date<input type="date" required value={newMatchDay.match_date} onChange={e=>setNewMatchDay(v=>({...v,match_date:e.target.value}))}/></label>
                </div><button className="primary" disabled={busy}>Enregistrer la date</button></form>
                <div className="form-grid" style={{marginTop:18}}>
                  {[
                    {title:"Calendrier Jeunes",test:d=>categories.some(c=>c.id===d.category_id&&(c.name||"").toLocaleLowerCase("fr").includes("jeun"))},
                    {title:"Calendrier Féminines",test:d=>categories.some(c=>c.id===d.category_id&&((c.name||"").toLocaleLowerCase("fr").includes("fémin")||(c.name||"").toLocaleLowerCase("fr").includes("femin")))},
                    {title:"Calendrier Seniors",test:d=>categories.some(c=>c.id===d.category_id&&(c.name||"").toLocaleLowerCase("fr").includes("senior"))}
                  ].map(cal=><div key={cal.title}><h3>{cal.title}</h3>{matchDays.filter(cal.test).sort((a,b)=>a.match_date.localeCompare(b.match_date)).map(d=><div className="person" key={d.id}><b>{d.title||"Journée"}</b><span>{new Date(d.match_date+"T12:00:00").toLocaleDateString("fr-FR")}</span><button type="button" className="absent" disabled={busy} title="Supprimer cette date" onClick={()=>deleteMatchDay(d)}><Trash2 size={16}/> Supprimer</button></div>)}{matchDays.filter(cal.test).length===0?<p className="muted">Aucune date programmée.</p>:null}</div>)}
                </div>
              </section>
              <section className="panel">
                <h3><CalendarDays size={18}/> Créer une rencontre</h3>
                <p className="muted">Choisis une équipe et une journée déjà programmée. Tu peux créer les rencontres progressivement.</p>
                <form onSubmit={addMatch}><div className="form-grid">
                  <label>Équipe<select required value={newMatch.team_id} onChange={e=>setNewMatch(v=>({...v,team_id:e.target.value,match_day_id:""}))}><option value="">Choisir…</option>{teams.filter(t=>t.active!==false).map(t=><option key={t.id} value={t.id}>{t.name} ({categories.find(c=>c.id===t.category_id)?.name||"Catégorie"})</option>)}</select></label>
                  <label>Journée<select required value={newMatch.match_day_id} onChange={e=>setNewMatch(v=>({...v,match_day_id:e.target.value}))}><option value="">Choisir une journée…</option>{matchDays.filter(d=>!newMatch.team_id||d.category_id===teams.find(t=>t.id===newMatch.team_id)?.category_id).sort((a,b)=>a.match_date.localeCompare(b.match_date)).map(d=><option key={d.id} value={d.id}>{d.title||"Journée"} · {new Date(d.match_date+"T12:00:00").toLocaleDateString("fr-FR")}</option>)}</select></label>
                  <label>Adversaire<input required value={newMatch.opponent} onChange={e=>setNewMatch(v=>({...v,opponent:e.target.value}))}/></label>
                  <label>Heure<input type="time" value={newMatch.match_time} onChange={e=>setNewMatch(v=>({...v,match_time:e.target.value}))}/></label>
                  <label>Lieu de la rencontre<select required value={newMatch.is_home?"home":"away"} onChange={e=>setNewMatch(v=>({...v,is_home:e.target.value==="home"}))}><option value="home">À domicile</option><option value="away">À l'extérieur</option></select></label>
                </div><button className="primary" disabled={busy||!matchDays.length}>Créer le match</button></form>
              </section>
              <section className="panel">
                <h3><CalendarDays size={18}/> Rencontres programmées</h3>
                {upcomingMatches.length===0 ? <p className="muted">Aucune rencontre à venir.</p> : <div className="attendance-list">
                  {upcomingMatches.map(m=><div className="person" key={m.id}><div><b>{teams.find(t=>t.id===m.team_id)?.name||"Équipe"} contre {m.opponent}</b><p className="muted">{new Date(m.match_date+"T12:00:00").toLocaleDateString("fr-FR")}{m.match_time?" · "+m.match_time:""}</p></div><button className="absent" disabled={busy} onClick={()=>deleteMatch(m.id)}><Trash2 size={16}/> Supprimer</button></div>)}
                </div>}
              </section>
            </>}
            {adminSection==="attendance"&&<section className="panel">
              <h3><ClipboardList size={18}/> Réponses des joueurs</h3>
              {upcomingMatches.length===0 ? <p className="muted">Aucun match à venir.</p> : <>
                <label>Match<select value={chosenMatch} onChange={e=>setChosenMatch(e.target.value)}>{upcomingMatches.map(m=><option key={m.id} value={m.id}>{new Date(m.match_date+"T12:00:00").toLocaleDateString("fr-FR")} · {m.opponent}</option>)}</select></label>
                <div className="attendance-list">{players.filter(p=>p.active!==false&&playerCategoryIds(p).includes(selectedMatch?.category_id)).map((p,i)=>{const s=statusOf(playerId(p));const badgeStyle=s==="present"?{backgroundColor:"#e1f7e9",color:"#176b37"}:s==="absent"?{backgroundColor:"#ffe5e5",color:"#a32626"}:{backgroundColor:"#fff0cf",color:"#805000"};return <div className="person" key={playerId(p)||i}><b>{playerName(p)}</b><span className="pill" style={badgeStyle}>{s==="present"?"Présent":s==="absent"?"Absent":"Sans réponse"}</span></div>})}</div>
              </>}
            </section>}
            {adminSection==="teams"&&<>
              <section className="panel">
                <h3><Plus size={18}/> Ajouter une équipe</h3>
                <form onSubmit={addTeam}>
                  <div className="form-grid">
                    <label>Nom de l'équipe<input required value={newTeam} onChange={e=>setNewTeam(e.target.value)} placeholder="Ex. D4 (1)"/></label>
                    <label>Groupe<select required value={newTeamCategory} onChange={e=>setNewTeamCategory(e.target.value)}><option value="">Choisir un groupe…</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                    <label>Rang de division<input required type="number" min="1" step="1" value={newTeamRank} onChange={e=>setNewTeamRank(e.target.value)}/></label>
                  </div>
                  <p className="hint">Le rang 1 correspond à la division la plus haute, puis 2, 3, etc.</p>
                  <button className="primary" disabled={busy}><Plus size={16}/> Ajouter l'équipe</button>
                </form>
              </section>
              <section className="panel">
                <h3><ShieldCheck size={18}/> Équipes du club</h3>
                <p className="hint">Tu peux modifier le nom ou le rang après une montée ou une descente. Les anciennes rencontres conservent leur division d'origine. Archiver une équipe ne supprime pas son historique.</p>
                {teams.length===0 ? <p className="muted">Aucune équipe enregistrée.</p> : <div className="attendance-list">{teams.map(t=>{
                  const edit=teamEdits[t.id]||{name:t.name,division_rank:String(t.division_rank||1)};
                  return <div className="person" key={t.id} style={{display:"block"}}>
                    <div className="muted">{categories.find(c=>c.id===t.category_id)?.name||"Catégorie non renseignée"} · {t.active===false?"Archivée":"Active"}</div>
                    <div className="form-grid">
                      <label>Nom<input value={edit.name} disabled={t.active===false} onChange={e=>setTeamEdits(current=>({...current,[t.id]:{...edit,name:e.target.value}}))}/></label>
                      <label>Rang de division<input type="number" min="1" step="1" value={edit.division_rank} disabled={t.active===false} onChange={e=>setTeamEdits(current=>({...current,[t.id]:{...edit,division_rank:e.target.value}}))}/></label>
                    </div>
                    <div className="choice-row">
                      {t.active!==false&&<button className="primary" disabled={busy} onClick={()=>saveTeam(t)}>Enregistrer</button>}
                      {t.active!==false?<button className="absent" disabled={busy} onClick={()=>setTeamActive(t,false)}>Archiver</button>:<button className="present" disabled={busy} onClick={()=>setTeamActive(t,true)}>Réactiver</button>}
                    </div>
                  </div>;
                })}</div>}
              </section>
            </>}
            {adminSection==="burns"&&<>
              <section className="panel">
                <h3><RefreshCw size={18}/> Remise à zéro des brûlages</h3>
                <p className="muted">Une remise à zéro archive les participations actives sans les supprimer. Les archives restent visibles ci-dessous et ne comptent plus dans les prochaines alertes.</p>
                <button className="absent" disabled={busy||burnRecords.filter(r=>!r.archived_at).length===0} onClick={()=>resetBurnRecords()}>
                  Réinitialiser tous les joueurs et tous les groupes
                </button>
              </section>
              <section className="panel">
                <h3>Remise à zéro par groupe ou par joueur</h3>
                <label>Groupe de compétition<select value={burnCategoryFilter} onChange={e=>setBurnCategoryFilter(e.target.value)}><option value="all">Tous les groupes</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                {burnCategoryFilter!=="all"&&<>
                  <button className="absent" disabled={busy||!burnRecords.some(r=>r.category_id===burnCategoryFilter&&!r.archived_at)} onClick={()=>resetBurnRecords({categoryId:burnCategoryFilter})}>Réinitialiser tous les joueurs de ce groupe</button>
                  <h3>Remettre à zéro un joueur</h3>
                  <div className="attendance-list">
                    {[...new Map(burnRecords.filter(r=>r.category_id===burnCategoryFilter&&!r.archived_at).map(r=>[r.player_id,r])).values()].map(r=>{
                      const player=players.find(p=>playerId(p)===r.player_id);
                      return <div className="person" key={r.player_id}><b>{player?playerName(player):"Joueur"}</b><button className="absent" disabled={busy} onClick={()=>resetBurnRecords({categoryId:burnCategoryFilter,playerId:r.player_id})}>Réinitialiser</button></div>;
                    })}
                    {!burnRecords.some(r=>r.category_id===burnCategoryFilter&&!r.archived_at)&&<p className="muted">Aucun brûlage actif dans ce groupe.</p>}
                  </div>
                </>}
              </section>
              <section className="panel">
                <h3>Historique des participations ({burnRecords.length})</h3>
                {burnRecords.length===0?<p className="muted">Aucune participation enregistrée pour le moment.</p>:<div className="attendance-list">
                  {burnRecords.filter(r=>burnCategoryFilter==="all"||r.category_id===burnCategoryFilter).map(r=>{
                    const player=players.find(p=>playerId(p)===r.player_id);
                    const team=teams.find(t=>t.id===r.team_id);
                    const category=categories.find(c=>c.id===r.category_id);
                    return <div className="person" key={r.id}>
                      <div><b>{player?playerName(player):"Joueur"} · {r.division_rank?`Division rang ${r.division_rank}`:(team?.name||"Équipe")}</b>
                        <p className="muted">{category?.name||"Groupe"} · {new Date(r.match_date+"T12:00:00").toLocaleDateString("fr-FR")}</p>
                        <span className={r.archived_at?"pill":"pill green"}>{r.archived_at?`Archivé le ${new Date(r.archived_at).toLocaleDateString("fr-FR")}`:"Actif"}</span>
                      </div>
                    </div>;
                  })}
                </div>}
              </section>
            </>}
            {adminSection==="compositions"&&<>
              <section className="panel">
                <h3><Users size={18}/> Préparer une composition</h3>
                {upcomingMatches.length===0 ? <p className="muted">Aucune rencontre à venir. Ajoute d'abord un match dans la rubrique Rencontres.</p> : <>
                  <label>Rencontre<select value={chosenMatch} onChange={e=>setChosenMatch(e.target.value)}>{upcomingMatches.map(m=><option key={m.id} value={m.id}>{new Date(m.match_date+"T12:00:00").toLocaleDateString("fr-FR")} · {teams.find(t=>t.id===m.team_id)?.name||"Équipe"} contre {m.opponent}</option>)}</select></label>
                  {selectedMatch&&<div className="match-info"><b>{teams.find(t=>t.id===selectedMatch.team_id)?.name||"Équipe"} contre {selectedMatch.opponent}</b><span>{categories.find(c=>c.id===selectedMatch.category_id)?.name||"Catégorie"} · {selectedMatch.is_home===false?"À l'extérieur":"À domicile"}</span></div>}
                  {burnChecking&&<p className="hint">Vérification des règles de brûlage…</p>}
                  {burnWarnings.length>0&&<div className="alert error"><AlertCircle size={18}/><div><b>Attention : alerte de brûlage</b>{burnWarnings.map(w=><p key={w.playerId}>{w.name} : {w.higherMatches} matchs joués dans une division supérieure pendant cette phase. {w.message}</p>)}<p className="hint">Cette alerte est informative : elle ne bloque pas la sélection du joueur.</p></div></div>}
                  {compositionLoading?<p className="muted">Chargement de la composition…</p>:<>
                    {currentComposition&&<p className="hint">Composition existante : {currentComposition.status==="draft"?"Brouillon":"Publiée"}. Toute modification remplace cette composition ; seule la version finalement publiée sera visible.</p>}
                    <h3>Joueurs présents ({presentPlayers.length})</h3>
                    {presentPlayers.length===0?<p className="muted">Aucun joueur n'a encore répondu « Présent » pour cette rencontre.</p>:<div className="attendance-list">{presentPlayers.map(p=><label className="person" key={playerId(p)}><span><input type="checkbox" checked={compositionPlayerIds.includes(playerId(p))} onChange={()=>toggleCompositionPlayer(playerId(p))}/> {playerName(p)}</span><span className="pill green">Présent</span></label>)}</div>}
                    <h3>Sans réponse ({unansweredPlayers.length})</h3>
                    {unansweredPlayers.length===0?<p className="muted">Tous les joueurs ont répondu.</p>:<div className="attendance-list">{unansweredPlayers.map(p=><label className="person" key={playerId(p)}><span><input type="checkbox" checked={compositionPlayerIds.includes(playerId(p))} onChange={()=>toggleCompositionPlayer(playerId(p))}/> {playerName(p)}</span><span className="pill">Sans réponse</span></label>)}</div>}
                    <h3>Joueurs absents ({absentPlayers.length})</h3>
                    {absentPlayers.length===0?<p className="muted">Aucun joueur absent déclaré.</p>:<div className="attendance-list">{absentPlayers.map(p=><div className="person" key={playerId(p)}><b>{playerName(p)}</b><span className="pill red">Absent</span></div>)}</div>}
                    <h3>Ordre de la composition ({compositionPlayerIds.length})</h3>
                    {compositionPlayerIds.length===0?<p className="muted">Coche les joueurs retenus ci-dessus.</p>:<div className="attendance-list">{compositionPlayerIds.map((id,index)=>{const p=players.find(x=>playerId(x)===id);return <div className="person" key={id}><b>{index+1}. {p?playerName(p):"Joueur"}</b><span><button type="button" className="ghost" disabled={busy||index===0} onClick={()=>moveCompositionPlayer(id,-1)}>↑</button> <button type="button" className="ghost" disabled={busy||index===compositionPlayerIds.length-1} onClick={()=>moveCompositionPlayer(id,1)}>↓</button></span></div>})}</div>}
                    <label>Notes (facultatif)<textarea rows="3" value={compositionNotes} onChange={e=>setCompositionNotes(e.target.value)} placeholder="Informations pour l'équipe…"/></label>
                    <div className="choice-row"><button className="primary" disabled={busy||compositionLoading||compositionPlayerIds.length===0} onClick={()=>saveComposition(false)}>Enregistrer le brouillon</button><button className="present" disabled={busy||compositionLoading||compositionPlayerIds.length===0} onClick={()=>saveComposition(true)}>Publier la composition</button></div>
                  </>}
                </>}
              </section>
            </>}
          </>
        )}
      </>}
      <footer>ASTT ST PERE COMPO · Application du club</footer>
    </main>
  </div>;
}
createRoot(document.getElementById("root")).render(<App/>);
