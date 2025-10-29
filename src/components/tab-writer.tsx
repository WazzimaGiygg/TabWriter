"use client";

import React, { useState, useEffect, useRef } from 'react';
import type { Item, TabData } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, X, Save, Upload, Lock, Printer, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import RichTextEditor from './rich-text-editor';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';

export default function TabWriter() {
  const [isClient, setIsClient] = useState(false);
  const [tabs, setTabs] = useState<TabData[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | undefined>();
  const [newItem, setNewItem] = useState({ title: '', titleFormat: 'p' as 'h1'|'h2'|'p' });
  const [newItemContent, setNewItemContent] = useState('');
  const [password, setPassword] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const encryptedFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
    if (!tabs || tabs.length === 0) {
        const initialTab: TabData = { id: crypto.randomUUID(), title: 'Aba 1', description: '', items: [] };
        setTabs([initialTab]);
        setActiveTabId(initialTab.id);
    }
  }, []);

  const addTab = () => {
    const newTab: TabData = { id: crypto.randomUUID(), title: `Aba ${tabs.length + 1}`, description: '', items: [] };
    setTabs(prevTabs => [...(Array.isArray(prevTabs) ? prevTabs : []), newTab]);
    setActiveTabId(newTab.id);
  };

  const proceedRemoveTab = (tabIdToRemove: string) => {
    let newActiveTabId = activeTabId;
    const validTabs = Array.isArray(tabs) ? tabs : [];
    if (activeTabId === tabIdToRemove) {
      const tabIndex = validTabs.findIndex(tab => tab.id === tabIdToRemove);
      if (validTabs.length > 1) {
        newActiveTabId = tabIndex > 0 ? validTabs[tabIndex - 1].id : validTabs[1].id;
      } else {
        newActiveTabId = undefined;
      }
    }
    const newTabs = validTabs.filter(tab => tab.id !== tabIdToRemove);
    setTabs(newTabs);
    setActiveTabId(newActiveTabId);
    if (newTabs.length === 0) {
      addTab();
    }
  };

  const updateTabDetails = (id: string, newDetails: Partial<TabData>) => {
    setTabs(tabs.map(tab => (tab.id === id ? { ...tab, ...newDetails } : tab)));
  };

  const addNewItemToTab = () => {
    if (!activeTabId) return;
    if (!newItem.title.trim() && !newItemContent.trim()) {
      toast({ title: 'Aviso', description: 'O item precisa de um título ou conteúdo.', variant: 'default' });
      return;
    }
    const newItemObject: Item = { id: crypto.randomUUID(), ...newItem, content: newItemContent };
    setTabs(tabs.map(tab => (tab.id === activeTabId ? { ...tab, items: [...tab.items, newItemObject] } : tab)));
    setNewItem({ title: '', titleFormat: 'p' });
    setNewItemContent('');
  };

  const removeItemFromTab = (itemId: string) => {
    if (!activeTabId) return;
    setTabs(tabs.map(tab => (tab.id === activeTabId ? { ...tab, items: tab.items.filter(item => item.id !== itemId) } : tab)));
  };

  const handleFileSave = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const save = () => handleFileSave(JSON.stringify(tabs), 'tabs.json', 'application/json');

  const saveEncrypted = () => {
    if (!password) {
      toast({ title: 'Erro', description: 'Por favor, insira uma senha para criptografar.', variant: 'destructive' });
      return;
    }
    if (!window.CryptoJS) {
      toast({ title: 'Erro', description: 'Biblioteca de criptografia não carregada.', variant: 'destructive' });
      return;
    }
    const encrypted = window.CryptoJS.AES.encrypt(JSON.stringify(tabs), password).toString();
    handleFileSave(encrypted, 'tabs.encrypted.json', 'text/plain');
  };

 const handleFileLoad = (event: React.ChangeEvent<HTMLInputElement>, isEncrypted: boolean) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = e => {
      const content = e.target?.result as string;
      let loadedTabs: any;
      try {
        if (isEncrypted) {
          if (!password) {
            toast({ title: 'Erro', description: 'Por favor, insira a senha para descriptografar.', variant: 'destructive' });
            return;
          }
          if (!window.CryptoJS) {
            toast({ title: 'Erro', description: 'Biblioteca de criptografia não carregada.', variant: 'destructive' });
            return;
          }
          const bytes = window.CryptoJS.AES.decrypt(content, password);
          const json = bytes.toString(window.CryptoJS.enc.Utf8);
          if (!json) throw new Error('Decryption failed');
          loadedTabs = JSON.parse(json);
        } else {
          loadedTabs = JSON.parse(content);
        }
        
        if (Array.isArray(loadedTabs)) {
          setTabs(loadedTabs);
          setActiveTabId(loadedTabs[0]?.id);
          toast({ title: 'Sucesso', description: `Arquivo ${isEncrypted ? 'criptografado' : ''} carregado.` });
        } else {
           throw new Error('Loaded data is not an array.');
        }

      } catch (err) {
        toast({ title: 'Erro', description: isEncrypted ? 'Senha incorreta ou arquivo corrompido.' : 'Erro ao carregar o arquivo. Certifique-se de que é um arquivo JSON válido.', variant: 'destructive' });
      }
    };
    reader.readAsText(file);
    if (event.target) event.target.value = ''; // Reset file input
  };
  
  const printContent = (htmlContent: string, title: string) => {
    const printWindow = window.open('', '', 'height=800,width=1000');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${title}</title>
            <style>
              body { font-family: 'Inter', sans-serif; margin: 2rem; }
              .page-break { page-break-before: always; }
              h1, h2, h3, p { margin: 1em 0; }
              .item { margin-bottom: 1.5rem; padding-bottom: 1.5rem; }
              @media print {
                body { margin: 1in; }
                .item { border: none; page-break-inside: avoid; }
              }
            </style>
          </head>
          <body>${htmlContent}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
       setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const formatItemsForPrint = (items: Item[]) => items.map(item => `<div class="item"><${item.titleFormat}>${item.title}</${item.titleFormat}>${item.content}</div>`).join('');

  const printActiveTab = () => {
    const activeTabData = tabs.find(t => t.id === activeTabId);
    if (!activeTabData) return;
    const content = `<h1>${activeTabData.title}</h1><p>${activeTabData.description}</p>${formatItemsForPrint(activeTabData.items)}`;
    printContent(content, `Imprimir - ${activeTabData.title}`);
  };

  const printAllTabs = () => {
    if (!Array.isArray(tabs)) return;
    const allContent = tabs.map(tab => `<div class="page-break"><h1>${tab.title}</h1><p>${tab.description}</p>${formatItemsForPrint(tab.items)}</div>`).join('');
    printContent(allContent, 'Imprimir Todas as Abas');
  };
  
  const validTabs = Array.isArray(tabs) ? tabs : [];


  if (!isClient) {
    return null; // or a loading skeleton
  }

  return (
    <div className="space-y-6">
      <header className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary font-headline">TabWriter</h1>
        <p className="text-muted-foreground">Gerenciamento de Prontuários Unificado</p>
      </header>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-center gap-2 p-4 sm:gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button><Save /> Salvar</Button></DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={save}>Salvar como JSON</DropdownMenuItem>
                <DropdownMenuItem onClick={saveEncrypted}>Salvar Criptografado</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button><Upload /> Carregar</Button></DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>Carregar de JSON</DropdownMenuItem>
                <DropdownMenuItem onClick={() => encryptedFileInputRef.current?.click()}>Carregar Criptografado</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline"><Printer /> Imprimir</Button></DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={printActiveTab}>Imprimir Aba Ativa</DropdownMenuItem>
                <DropdownMenuItem onClick={printAllTabs}>Imprimir Todas as Abas</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Separator orientation="vertical" className="h-10 mx-2 hidden sm:block" />

            <div className="relative w-full sm:w-auto">
                <Input id="password" type="password" placeholder="Senha para criptografia" value={password} onChange={e => setPassword(e.target.value)} className="w-full sm:w-64 pl-10" />
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
            <input type="file" ref={fileInputRef} onChange={(e) => handleFileLoad(e, false)} accept=".json" className="hidden" />
            <input type="file" ref={encryptedFileInputRef} onChange={(e) => handleFileLoad(e, true)} accept=".json" className="hidden" />
        </CardContent>
      </Card>
      
      <Tabs value={activeTabId} onValueChange={setActiveTabId} className="w-full">
        <div className="flex items-center border-b">
            <TabsList className="bg-transparent p-0 border-0 rounded-none">
            {validTabs.map((tab) => (
                <div key={tab.id} className="relative flex items-center group">
                    <TabsTrigger value={tab.id} className="data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none pr-8">
                        {tab.title}
                    </TabsTrigger>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                           <Button variant="ghost" size="icon" className="absolute right-0.5 h-6 w-6 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity" onClick={e => {e.stopPropagation();}}><X className="h-4 w-4" /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                <AlertDialogDescription>Esta ação não pode ser desfeita. Isso removerá permanentemente a aba e todos os seus itens.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => proceedRemoveTab(tab.id)}>Continuar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            ))}
            </TabsList>
            <Button variant="ghost" size="icon" onClick={addTab} className="ml-2"><Plus /></Button>
        </div>

        {validTabs.map(tab => (
            <TabsContent key={tab.id} value={tab.id} className="mt-4 space-y-6">
                <Card>
                    <CardHeader><CardTitle>Detalhes da Aba</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <Input placeholder="Título da aba" value={tab.title} onChange={e => updateTabDetails(tab.id, { title: e.target.value })} />
                        <Textarea placeholder="Descrição da aba" value={tab.description} onChange={e => updateTabDetails(tab.id, { description: e.target.value })} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Adicionar Novo Item</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                            <Input id="new-item-title" placeholder="Título do item" value={newItem.title} onChange={e => setNewItem({ ...newItem, title: e.target.value })} className="flex-grow" />
                             <Select value={newItem.titleFormat} onValueChange={(value: 'h1' | 'h2' | 'p') => setNewItem({ ...newItem, titleFormat: value })}>
                                <SelectTrigger className="w-full sm:w-[180px]">
                                    <SelectValue placeholder="Formato do Título" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="h1">Título 1 (H1)</SelectItem>
                                    <SelectItem value="h2">Título 2 (H2)</SelectItem>
                                    <SelectItem value="p">Parágrafo</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <RichTextEditor id={`editor-${tab.id}`} value={newItemContent} onChange={setNewItemContent} placeholder="Conteúdo do item..." />
                    </CardContent>
                    <CardFooter>
                      <Button onClick={addNewItemToTab}><Plus className="mr-2 h-4 w-4" />Adicionar Item</Button>
                    </CardFooter>
                </Card>
                
                <Card>
                    <CardHeader>
                        <CardTitle>Itens</CardTitle>
                        <CardDescription>{tab.items.length > 0 ? `Total de ${tab.items.length} item(s).` : 'Nenhum item adicionado ainda.'}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {tab.items.map(item => (
                            <Card key={item.id} className="p-4 flex justify-between items-start group">
                                <div className="prose prose-sm dark:prose-invert max-w-none w-full mr-2">
                                    {React.createElement(item.titleFormat, { children: item.title })}
                                    <div dangerouslySetInnerHTML={{ __html: item.content }} />
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => removeItemFromTab(item.id)} className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                            </Card>
                        ))}
                    </CardContent>
                </Card>

            </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
