const buckets=new Map();
const json=(status,error)=>new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const modePrompt={FAST:'Ưu tiên nhanh, rõ ràng và ngắn gọn.',PRO:'Phân tích kỹ, giải thích có cấu trúc và chú ý chất lượng code.',MAX:'Xử lý vấn đề phức tạp cẩn thận, kiểm tra giả định và nêu giới hạn.'};
export default async request=>{
 if(request.method!=='POST')return json(405,'Chỉ hỗ trợ POST.');
 const ip=request.headers.get('x-nf-client-connection-ip')||'unknown',now=Date.now(),recent=(buckets.get(ip)||[]).filter(t=>now-t<60000);
 if(recent.length>=12)return json(429,'Bạn gửi yêu cầu quá nhanh. Hãy thử lại sau một phút.');recent.push(now);buckets.set(ip,recent);
 const supabaseUrl=process.env.SUPABASE_URL,supabaseAnon=process.env.SUPABASE_ANON_KEY;
 if(supabaseUrl&&supabaseAnon){const auth=request.headers.get('authorization')||'';if(!auth.startsWith('Bearer '))return json(401,'Bạn cần đăng nhập để sử dụng GLUSE GPT.');try{const check=await fetch(`${supabaseUrl.replace(/\/$/,'')}/auth/v1/user`,{headers:{apikey:supabaseAnon,Authorization:auth}});if(!check.ok)return json(401,'Phiên đăng nhập hết hạn. Hãy đăng nhập lại.');}catch{return json(503,'Không thể xác minh tài khoản lúc này.');}}
 const key=process.env.OPENROUTER_API_KEY;if(!key)return json(503,'Chưa cấu hình OPENROUTER_API_KEY trong Netlify.');
 let body;try{body=await request.json();}catch{return json(400,'Dữ liệu gửi lên không hợp lệ.');}
 if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>30)return json(400,'Lịch sử hội thoại không hợp lệ.');
 if(!modePrompt[body.mode])return json(400,'Chế độ AI không hợp lệ.');
 const messages=body.messages.map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content||'').slice(0,20000)}));
 const files=Array.isArray(body.files)?body.files.slice(0,5):[];const context=files.map(f=>`\n\n--- Tệp: ${String(f.name||'file').slice(0,100)} ---\n${String(f.content||'').slice(0,40000)}`).join('');
 if(context.length>150000)return json(413,'Tổng dung lượng nội dung tệp quá lớn.');messages[messages.length-1].content+=context;
 if(!messages[messages.length-1].content.trim())return json(400,'Tin nhắn không được để trống.');
 const model=String(body.model||process.env.OPENROUTER_MODEL||['openrouter','free'].join('/')).slice(0,160),abort=new AbortController(),timer=setTimeout(()=>abort.abort(),90000);
 try{
  const upstream=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',signal:abort.signal,headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','HTTP-Referer':process.env.URL||'https://gluse-gpt.netlify.app','X-Title':'GLUSE GPT'},body:JSON.stringify({model,stream:true,temperature:0.6,messages:[{role:'system',content:`Bạn là GLUSE GPT, trợ lý thân thiện, chính xác, ưu tiên tiếng Việt. ${modePrompt[body.mode]} Không bịa kết quả kiểm thử.`},...messages]})});
  if(!upstream.ok){const raw=await upstream.text();let detail='';try{detail=JSON.parse(raw).error?.message||'';}catch{}clearTimeout(timer);if(upstream.status===401||upstream.status===403)return json(502,'API key OpenRouter không hợp lệ hoặc chưa có quyền.');if(upstream.status===429)return json(429,'OpenRouter đã chạm giới hạn hoặc hết hạn mức.');return json(upstream.status>=500?502:upstream.status,detail.slice(0,250)||`OpenRouter phản hồi ${upstream.status}.`);}
  const stream=new ReadableStream({async start(out){const reader=upstream.body.getReader(),decoder=new TextDecoder(),encoder=new TextEncoder();let buffer='';try{while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop()||'';for(const line of lines){if(!line.startsWith('data:'))continue;const raw=line.slice(5).trim();if(raw==='[DONE]')continue;try{const data=JSON.parse(raw),text=data.choices?.[0]?.delta?.content;if(typeof text==='string'&&text)out.enqueue(encoder.encode(`data: ${JSON.stringify({text})}\n\n`));}catch{}}}out.enqueue(encoder.encode('data: [DONE]\n\n'));}catch(e){out.enqueue(encoder.encode(`data: ${JSON.stringify({error:e.name==='AbortError'?'AI phản hồi quá thời gian.':'Kết nối AI bị gián đoạn.'})}\n\n`));}finally{clearTimeout(timer);out.close();}},cancel(){clearTimeout(timer);abort.abort();}});
  return new Response(stream,{headers:{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'}});
 }catch(e){clearTimeout(timer);return json(e.name==='AbortError'?504:502,e.name==='AbortError'?'AI phản hồi quá thời gian.':'Không thể kết nối tới OpenRouter.');}
};
