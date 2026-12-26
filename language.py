"""Local, lazy-loaded text generation. No prompts are sent to model hosts."""
import os
import json
from threading import Lock

generation = Lock()
engine = None

def suggest(task, text, vocabulary, context=''):
    global engine
    if task not in ('rewrite','reply') or not isinstance(text,str) or not text.strip():
        raise ValueError('Invalid task')
    if not isinstance(vocabulary,list) or not all(isinstance(x,str) for x in vocabulary):
        raise ValueError('Invalid vocabulary')
    if not isinstance(context,str):
        raise ValueError('Invalid context')
    instruction = ('Paraphrase the user sentence. Preserve meaning, names, negation and numbers. Do not answer questions.'
                   if task=='rewrite' else 'Answer the user as a friendly radio host. Prefer one suitable response from the phrase bank. Do not repeat the question.')
    vocab = ' | '.join(vocabulary[:80])[:500]
    system = (instruction+' Respond in the same language as the user. Use Traditional Chinese for Chinese. '
              'Output just one short sentence without commentary. Prefer these available phrases when relevant: '+vocab)
    messages = [{'role':'system','content':system}]
    if task=='rewrite':
        messages.extend([{'role':'user','content':'Are you ready?'},{'role':'assistant','content':'Ready to go?'},{'role':'user','content':'你現在過得怎麼樣？'},{'role':'assistant','content':'你最近好嗎？'}])
    if task=='reply' and context:
        messages.append({'role':'assistant','content':context[:150]})
    messages.append({'role':'user','content':('Rewrite this sentence with the same meaning, keeping a question as a question. Output only the rewritten sentence: '+text[:250]) if task=='rewrite' else text[:250]})
    # Limit on-air replies to actual phrases, with an explicit abstention option.
    grammar = None
    if task=='reply' and vocabulary:
        from llama_cpp import LlamaGrammar
        phrases=[]
        for value in vocabulary[:80]:
            phrase=' '.join(value.split())[:50]
            if phrase and sum(map(len,phrases))+len(phrase)<=500:
                phrases.append(phrase)
        if phrases:
            literals=' | '.join(json.dumps(v,ensure_ascii=False) for v in phrases)
            grammar=LlamaGrammar.from_string('root ::= "..." | phrase (" " phrase)? (" " phrase)?\nphrase ::= '+literals,verbose=False)
            messages[0]['content']=('Select one to three exact phrases to answer the user naturally. '
                'Return ... if none are suitable. Phrase bank: '+' | '.join(phrases))
    with generation:
        if engine is None:
            from llama_cpp import Llama
            from huggingface_hub import hf_hub_download
            path = os.getenv('BEE_GGUF')
            if not path:
                path = hf_hub_download('Qwen/Qwen2.5-1.5B-Instruct-GGUF',
                    'qwen2.5-1.5b-instruct-q4_k_m.gguf',revision='91cad51170dc346986eccefdc2dd33a9da36ead9')
            engine = Llama(model_path=path,n_ctx=3072,n_threads=4,verbose=False)
        out=engine.create_chat_completion(messages=messages,max_tokens=80,temperature=.25,seed=42,grammar=grammar)
        return out['choices'][0]['message']['content'].strip().strip('"')[:250]
