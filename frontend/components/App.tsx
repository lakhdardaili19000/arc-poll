"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "question", type: "string" }, { name: "opts", type: "string[]" }, { name: "durationHours", type: "uint256" }], outputs: [] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "option", type: "uint256" }], outputs: [] },
  { name: "getPoll", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "question", type: "string" }, { name: "endTime", type: "uint256" }, { name: "totalVotes", type: "uint256" }, { name: "closed", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getOptions", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "string[]" }, { type: "uint256[]" }] },
  { name: "getMyVote", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "u", type: "address" }], outputs: [{ type: "bool" }, { type: "uint256" }] },
  { name: "totalPolls", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;
const COLORS = ["bg-blue-500","bg-purple-500","bg-green-500","bg-yellow-500","bg-pink-500","bg-cyan-500","bg-orange-500","bg-red-500"];

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"view"|"create">("view");
  const [viewId, setViewId] = useState("0");
  const [form, setForm] = useState({ question: "", opts: ["", ""], hours: "24" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPolls" });
  const { data: poll, refetch: rPoll } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPoll", args: [BigInt(viewId||"0")] });
  const { data: opts, refetch: rOpts } = useReadContract({ address: ADDR, abi: ABI, functionName: "getOptions", args: [BigInt(viewId||"0")] });
  const { data: myVote, refetch: rMyVote } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyVote", args: poll && address ? [BigInt(viewId), address] : undefined, query: { enabled: !!poll && !!address } });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rPoll(); rOpts(); rMyVote(); reset(); setForm({question:"",opts:["",""],hours:"24"}); setTab("view"); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;
  const now = Math.floor(Date.now()/1000);
  const active = poll && Number(poll.endTime) > now && !poll.closed;
  const totalVotes = poll ? Number(poll.totalVotes) : 0;
  const voted = myVote?.[0];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">📊</span><span className="font-bold text-lg">Arc Poll</span><span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} polls</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-purple-400 to-fuchsia-500 bg-clip-text text-transparent">Polls 📊</h1><p className="text-gray-400 text-sm mt-1">Free on-chain opinion polls</p></div>
        {busy && <div className="text-center text-sm text-purple-400 bg-purple-500/10 border border-purple-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["view","create"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-purple-500 text-white":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"New Poll":"View Poll"}</button>)}</div>
        {tab === "create" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Question</label><input value={form.question} onChange={e=>setForm(f=>({...f,question:e.target.value}))} placeholder="What's your favorite...?" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" /></div>
          <div className="space-y-2"><label className="text-xs text-gray-500 uppercase tracking-wider">Options</label>
            {form.opts.map((o,i)=><div key={i} className="flex gap-2"><input value={o} onChange={e=>setForm(f=>{const op=[...f.opts];op[i]=e.target.value;return{...f,opts:op};})} placeholder={`Option ${i+1}`} className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none" />{form.opts.length>2&&<button onClick={()=>setForm(f=>({...f,opts:f.opts.filter((_,j)=>j!==i)}))} className="px-2 text-gray-500 hover:text-red-400">✕</button>}</div>)}
            {form.opts.length<8 && <button onClick={()=>setForm(f=>({...f,opts:[...f.opts,""]}))} className="text-xs text-purple-400 hover:underline">+ Add option</button>}
          </div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Duration (hours)</label><input value={form.hours} onChange={e=>setForm(f=>({...f,hours:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" /></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.question,form.opts.filter(o=>o.trim()),BigInt(form.hours||"1")]})} disabled={!isConnected||busy||!form.question||form.opts.filter(o=>o.trim()).length<2} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"Creating...":"Create Poll 📊"}</button>
        </div>}
        {tab === "view" && <div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Poll ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" />
          {poll && opts && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start"><div><h3 className="font-bold text-lg">{poll.question}</h3><p className="text-xs text-gray-500">by {fmt(poll.creator)} · {totalVotes} votes</p></div><span className={`text-xs px-2 py-1 rounded-full font-semibold ${active?"bg-purple-500/20 text-purple-400":"bg-gray-700 text-gray-400"}`}>{active?"Open":"Closed"}</span></div>
            <div className="space-y-2">{opts[0].map((label,i)=>{const count=Number(opts[1][i]);const pct=totalVotes>0?Math.round(count*100/totalVotes):0;const mine=voted&&Number(myVote?.[1])===i;return(
              <button key={i} onClick={()=>active&&!voted&&isConnected&&writeContract({address:ADDR,abi:ABI,functionName:"vote",args:[BigInt(viewId),BigInt(i)]})} disabled={!active||voted||busy||!isConnected} className={`w-full relative overflow-hidden rounded-xl border text-left ${mine?"border-purple-500":"border-gray-700"} ${active&&!voted?"hover:border-purple-500 cursor-pointer":"cursor-default"} disabled:cursor-default`}>
                <div className={`absolute inset-0 ${COLORS[i%COLORS.length]} opacity-20`} style={{width:`${pct}%`}} />
                <div className="relative flex justify-between items-center px-4 py-3"><span className="text-sm font-medium">{label} {mine&&"✓"}</span><span className="text-sm text-gray-400">{count} · {pct}%</span></div>
              </button>);})}</div>
            {voted && <div className="text-center text-purple-400 text-sm">You voted: {opts[0][Number(myVote?.[1])]}</div>}
            {!isConnected && <div className="text-center text-gray-600 text-sm">Connect wallet to vote</div>}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
