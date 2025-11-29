
import React, { useState, useEffect, useCallback } from 'react';
import type { Character, Dialogue, Environment } from './types';
import { Section } from './components/Section';
import { OutputBox } from './components/OutputBox';
import { RACE_OPTIONS, GENDER_OPTIONS, VOICE_OPTIONS, LIGHTING_OPTIONS, CAMERA_ANGLE_OPTIONS, SHOT_TYPE_OPTIONS, CAMERA_MOVEMENT_OPTIONS } from './constants';

const initialCharacter: Omit<Character, 'id'> = {
    race: 'Indonesia',
    customRace: '',
    gender: 'Pria',
    age: '25',
    outfit: 'Kaos putih dan celana jeans',
    hairstyle: 'Rambut pendek hitam',
    voice: 'Baritone',
    description: 'Seorang petualang yang pemberani.',
};

// Helper Components
const InputField: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; placeholder?: string, type?: string, disabled?: boolean }> = ({ label, value, onChange, placeholder, type = 'text', disabled = false }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-on-surface-muted mb-1">{label}</label>
        <input type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled} className="w-full bg-brand-bg border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition disabled:opacity-50" />
    </div>
);

const SelectField: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; options: readonly string[] | readonly { value: string; description: string; }[], disabled?: boolean }> = ({ label, value, onChange, options, disabled = false }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-on-surface-muted mb-1">{label}</label>
        <select value={value} onChange={onChange} disabled={disabled} className="w-full bg-brand-bg border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition disabled:opacity-50">
            {options.map((opt, index) => {
                const optionValue = typeof opt === 'string' ? opt : opt.value;
                const optionLabel = typeof opt === 'string' ? opt : `${opt.value} - ${opt.description}`;
                return <option key={index} value={optionValue}>{optionLabel}</option>
            })}
        </select>
    </div>
);

const TextAreaField: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; placeholder?: string, disabled?: boolean, rows?: number }> = ({ label, value, onChange, placeholder, disabled = false, rows = 3 }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-on-surface-muted mb-1">{label}</label>
        <textarea value={value} onChange={onChange} placeholder={placeholder} disabled={disabled} rows={rows} className="w-full bg-brand-bg border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition disabled:opacity-50" />
    </div>
);


export default function App() {
    // Mode State
    const [activeTab, setActiveTab] = useState<'text-to-video' | 'image-to-video'>('text-to-video');

    // Text to Video State
    const [characters, setCharacters] = useState<Character[]>([{...initialCharacter, id: crypto.randomUUID() }]);
    const [dialogues, setDialogues] = useState<Dialogue[]>([]);
    
    // Shared State (Environment)
    const [environment, setEnvironment] = useState<Environment>({
        description: 'Sebuah pasar malam yang ramai di Jakarta',
        lighting: 'neon lighting',
        cameraAngle: 'eye-level shot',
        shotType: 'medium shot',
        cameraMovement: 'static camera',
        style: 'Cinematic', // Changed default to match example
        negativePrompt: 'bad quality, distorted, blurry, watermark, text overlay, bad anatomy, deformed, ugly, pixelated, low resolution, static camera (if movement requested), shaky camera (if static requested)',
    });

    // Image to Video State
    const [imgAspectRatio, setImgAspectRatio] = useState('Tetap (Sesuai Gambar)');
    const [imgFocus, setImgFocus] = useState('Dada, bahu, wajah model yang mengenakan atasan olahraga, dan detail kain.');
    const [imgAction, setImgAction] = useState('Berbicara (Lip-Sync) dengan ekspresi antusias, tangan kanan merapikan hoodie di bahu.');
    
    // Split imgCamera into Type (Selection) and Detail (Manual Input)
    const [imgCameraType, setImgCameraType] = useState('medium shot');
    const [imgCameraDetail, setImgCameraDetail] = useState('perlahan zoom in ke wajah dan bahu model, lalu panning ke bawah.');
    
    const [imgBackground, setImgBackground] = useState('Berubah natural mengikuti gerakan model.');
    const [imgDialogues, setImgDialogues] = useState<{id: string, text: string}[]>([
        { id: '1', text: 'Produk ini lagi viral banget! Kenapa? Desain modis dan nyaman.' }
    ]);
    
    // Output State
    const [promptIndo, setPromptIndo] = useState('');
    const [promptEng, setPromptEng] = useState('');
    const [promptJson, setPromptJson] = useState('');

    const generatePrompts = useCallback(() => {
        if (activeTab === 'text-to-video') {
            // --- Text to Video Generation ---
            const jsonObject = {
                mode: "text-to-video",
                characters: characters.map((c, i) => ({
                    name: `Karakter ${i + 1}`,
                    attributes: {
                        race: c.race === 'Lainnya...' ? c.customRace : c.race,
                        gender: c.gender,
                        age: c.age,
                        outfit: c.outfit,
                        hairstyle: c.hairstyle,
                        voice: c.voice,
                    },
                    description_and_action: c.description,
                })),
                scene: {
                    environment: environment.description,
                    lighting: environment.lighting,
                    style: environment.style,
                    camera: {
                        angle: environment.cameraAngle,
                        shot_type: environment.shotType,
                        movement: environment.cameraMovement,
                    },
                    negative_prompt: environment.negativePrompt,
                },
                dialogues: dialogues.map(d => {
                    const charIndex = characters.findIndex(c => c.id === d.characterId);
                    return {
                        character: `Karakter ${charIndex + 1}`,
                        line: d.text,
                    };
                }),
            };
            setPromptJson(JSON.stringify(jsonObject, null, 2));

            let indo = `Sebuah video dengan gaya ${environment.style}. Tipe pengambilan gambar: ${environment.shotType}, sudut kamera: ${environment.cameraAngle}, dan gerakan kamera: ${environment.cameraMovement}. Adegan berlatar di ${environment.description} dengan pencahayaan ${environment.lighting}.\n\n`;
            indo += `Menampilkan ${characters.length} karakter:\n`;
            characters.forEach((c, i) => {
                const race = c.race === 'Lainnya...' ? c.customRace : c.race;
                indo += `- Karakter ${i + 1}: Seorang ${c.gender} ras ${race} berusia ${c.age} tahun. Mengenakan ${c.outfit} dengan gaya rambut ${c.hairstyle}. Deskripsi/aksi: ${c.description}\n`;
            });
            if (dialogues.length > 0) {
                indo += `\nDialog:\n`;
                dialogues.forEach(d => {
                    const charIndex = characters.findIndex(c => c.id === d.characterId);
                    indo += `- Karakter ${charIndex + 1}: "${d.text}"\n`;
                });
            }
            indo += `\nNegative Prompt: ${environment.negativePrompt}`;
            setPromptIndo(indo);

            let eng = `A video in a ${environment.style} style. Shot type: ${environment.shotType}, camera angle: ${environment.cameraAngle}, and camera movement: ${environment.cameraMovement}. The scene is set in ${environment.description} with ${environment.lighting}.\n\n`;
            eng += `Featuring ${characters.length} character(s):\n`;
            characters.forEach((c, i) => {
                const race = c.race === 'Lainnya...' ? c.customRace : c.race;
                const gender = c.gender === 'Pria' ? 'male' : c.gender === 'Wanita' ? 'female' : 'non-binary';
                eng += `- Character ${i + 1}: A ${c.age}-year-old ${race} ${gender}. Wearing ${c.outfit} with a ${c.hairstyle} hairstyle. Description/action: ${c.description}\n`;
            });
            if (dialogues.length > 0) {
                eng += `\nDialogue:\n`;
                dialogues.forEach(d => {
                    const charIndex = characters.findIndex(c => c.id === d.characterId);
                    eng += `- Character ${charIndex + 1}: "${d.text}"\n`;
                });
            }
            eng += `\nNegative Prompt: ${environment.negativePrompt}`;
            setPromptEng(eng);
        } else {
            // --- Image to Video Generation ---
            // Combine Camera Type and Detail
            const imgCameraCombined = imgCameraDetail ? `${imgCameraType}, ${imgCameraDetail}` : imgCameraType;

            const jsonObject = {
                mode: "image-to-video",
                settings: {
                    style: environment.style,
                    aspect_ratio: imgAspectRatio,
                    negative_prompt: environment.negativePrompt
                },
                visual_details: {
                    focus: imgFocus,
                    model_action: imgAction,
                    camera_movement: imgCameraCombined,
                    background: imgBackground
                },
                dialogues: imgDialogues.map(d => ({ speaker: "SPEAKER", line: d.text }))
            };
            setPromptJson(JSON.stringify(jsonObject, null, 2));

            let indo = `[IMG2VID: ${environment.style}]\n`;
            indo += `ASPEK RASIO: ${imgAspectRatio}\n`;
            indo += `FOKUS: ${imgFocus}\n`;
            indo += `AKSI MODEL: ${imgAction}\n`;
            indo += `GERAKAN KAMERA: ${imgCameraCombined}\n`;
            indo += `BACKGROUND: ${imgBackground}\n\n`;
            
            if (imgDialogues.length > 0) {
                indo += `DIALOG (Indonesia):\n`;
                imgDialogues.forEach(d => {
                    indo += `- SPEAKER: "${d.text}"\n`;
                });
                indo += `\n`;
            }
            indo += `NEGATIVE PROMPT: ${environment.negativePrompt}`;
            setPromptIndo(indo);

            let eng = `[IMG2VID: ${environment.style}]\n`;
            eng += `ASPECT RATIO: ${imgAspectRatio}\n`;
            eng += `FOCUS: ${imgFocus}\n`;
            eng += `MODEL ACTION: ${imgAction}\n`;
            eng += `CAMERA MOVEMENT: ${imgCameraCombined}\n`;
            eng += `BACKGROUND: ${imgBackground}\n\n`;

            if (imgDialogues.length > 0) {
                eng += `DIALOGUE:\n`;
                imgDialogues.forEach(d => {
                    eng += `- SPEAKER: "${d.text}"\n`;
                });
                eng += `\n`;
            }
            eng += `NEGATIVE PROMPT: ${environment.negativePrompt}`;
            setPromptEng(eng);
        }

    }, [activeTab, characters, dialogues, environment, imgAspectRatio, imgFocus, imgAction, imgCameraType, imgCameraDetail, imgBackground, imgDialogues]);
    
    useEffect(() => {
        generatePrompts();
    }, [generatePrompts]);

    // Handlers for Text to Video
    const handleAddCharacter = () => setCharacters(prev => [...prev, { ...initialCharacter, id: crypto.randomUUID() }]);
    const handleUpdateCharacter = (id: string, field: keyof Character, value: any) => setCharacters(prev => prev.map(c => c.id === id ? { ...c, [field]: value } : c));
    const handleDeleteCharacter = (id: string) => {
        setCharacters(prev => prev.filter(c => c.id !== id));
        setDialogues(prev => prev.filter(d => d.characterId !== id));
    };
    const handleAddDialogue = () => characters.length > 0 && setDialogues(prev => [...prev, { id: crypto.randomUUID(), characterId: characters[0].id, text: '' }]);
    const handleUpdateDialogue = (id: string, field: keyof Dialogue, value: string) => setDialogues(prev => prev.map(d => d.id === id ? { ...d, [field]: value } : d));
    const handleDeleteDialogue = (id: string) => setDialogues(prev => prev.filter(d => d.id !== id));
    
    const handleUpdateEnvironment = (field: keyof Environment, value: string) => setEnvironment(prev => ({ ...prev, [field]: value }));

    // Handlers for Image to Video
    const handleAddImgDialogue = () => setImgDialogues(prev => [...prev, { id: crypto.randomUUID(), text: '' }]);
    const handleUpdateImgDialogue = (id: string, value: string) => setImgDialogues(prev => prev.map(d => d.id === id ? { ...d, text: value } : d));
    const handleDeleteImgDialogue = (id: string) => setImgDialogues(prev => prev.filter(d => d.id !== id));

    return (
        <div className="min-h-screen p-4 md:p-8">
            <header className="text-center mb-10">
                <h1 className="text-4xl md:text-5xl font-bold text-white">VEO3 Prompt Generator</h1>
                <p className="text-on-surface-muted mt-2">Buat prompt video kompleks dengan mudah.</p>
                
                {/* Tab Navigation */}
                <div className="flex justify-center mt-6 space-x-4">
                    <button 
                        onClick={() => setActiveTab('text-to-video')}
                        className={`px-6 py-2 rounded-full font-bold transition-all ${activeTab === 'text-to-video' ? 'bg-primary text-white shadow-lg scale-105' : 'bg-surface text-on-surface-muted hover:bg-gray-700'}`}
                    >
                        Text to Video
                    </button>
                    <button 
                        onClick={() => setActiveTab('image-to-video')}
                        className={`px-6 py-2 rounded-full font-bold transition-all ${activeTab === 'image-to-video' ? 'bg-primary text-white shadow-lg scale-105' : 'bg-surface text-on-surface-muted hover:bg-gray-700'}`}
                    >
                        Image to Video
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Inputs Column */}
                <div>
                    {activeTab === 'text-to-video' ? (
                        <>
                            <Section title="Karakter" actions={<button onClick={handleAddCharacter} className="bg-primary hover:bg-primary-variant text-white font-bold py-2 px-4 rounded transition-colors">Tambah Karakter</button>}>
                                {characters.map((char, index) => (
                                    <div key={char.id} className="bg-brand-bg p-4 rounded-lg mb-4 border border-border-color">
                                        <div className="flex justify-between items-center mb-3">
                                            <h3 className="text-lg font-semibold text-on-surface">Karakter {index + 1}</h3>
                                            <button onClick={() => handleDeleteCharacter(char.id)} className="text-red-500 hover:text-red-400 font-bold py-1 px-3 rounded">Hapus</button>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <SelectField label="Ras/Etnis" value={char.race} onChange={(e) => handleUpdateCharacter(char.id, 'race', e.target.value)} options={RACE_OPTIONS} />
                                                {char.race === 'Lainnya...' && <InputField label="Ras Kustom" value={char.customRace} onChange={(e) => handleUpdateCharacter(char.id, 'customRace', e.target.value)} placeholder="e.g., Elf, Cyborg" />}
                                                <SelectField label="Gender" value={char.gender} onChange={(e) => handleUpdateCharacter(char.id, 'gender', e.target.value)} options={GENDER_OPTIONS} />
                                                <InputField label="Usia" type="number" value={char.age} onChange={(e) => handleUpdateCharacter(char.id, 'age', e.target.value)} placeholder="e.g., 30" />
                                                <InputField label="Outfit" value={char.outfit} onChange={(e) => handleUpdateCharacter(char.id, 'outfit', e.target.value)} placeholder="e.g., Jaket kulit hitam" />
                                                <InputField label="Gaya Rambut" value={char.hairstyle} onChange={(e) => handleUpdateCharacter(char.id, 'hairstyle', e.target.value)} placeholder="e.g., Mohawk" />
                                                <SelectField label="Suara" value={char.voice} onChange={(e) => handleUpdateCharacter(char.id, 'voice', e.target.value)} options={VOICE_OPTIONS} />
                                            </div>
                                            <div>
                                                <TextAreaField label="Deskripsi & Aksi" value={char.description} onChange={(e) => handleUpdateCharacter(char.id, 'description', e.target.value)} placeholder="e.g., Sedang duduk di kafe sambil membaca buku." />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </Section>

                            <Section title="Dialog" actions={<button onClick={handleAddDialogue} disabled={characters.length === 0} className="bg-primary hover:bg-primary-variant text-white font-bold py-2 px-4 rounded transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed">Tambah Dialog</button>}>
                                {dialogues.map((dialogue) => (
                                    <div key={dialogue.id} className="flex items-start gap-4 mb-3 p-3 bg-brand-bg rounded-lg border border-border-color">
                                        <select value={dialogue.characterId} onChange={(e) => handleUpdateDialogue(dialogue.id, 'characterId', e.target.value)} className="bg-surface border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition">
                                            {characters.map((c, i) => <option key={c.id} value={c.id}>Karakter {i + 1}</option>)}
                                        </select>
                                        <textarea value={dialogue.text} onChange={(e) => handleUpdateDialogue(dialogue.id, 'text', e.target.value)} placeholder={`Teks dialog untuk karakter...`} rows={2} className="flex-grow bg-surface border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition" />
                                        <button onClick={() => handleDeleteDialogue(dialogue.id)} className="text-red-500 hover:text-red-400 font-bold py-1 px-3 self-center">Hapus</button>
                                    </div>
                                ))}
                                {characters.length === 0 && <p className="text-on-surface-muted">Harap tambahkan karakter terlebih dahulu untuk memulai dialog.</p>}
                            </Section>

                            <Section title="Lingkungan & Kamera">
                                <InputField label="Deskripsi Lingkungan" value={environment.description} onChange={(e) => handleUpdateEnvironment('description', e.target.value)} placeholder="e.g., Hutan pinus berkabut di pagi hari" />
                                <InputField label="Gaya Visual (Style)" value={environment.style} onChange={(e) => handleUpdateEnvironment('style', e.target.value)} placeholder="e.g., Cinematic, Anime, 3D Render" />
                                <SelectField label="Pencahayaan" value={environment.lighting} onChange={(e) => handleUpdateEnvironment('lighting', e.target.value)} options={LIGHTING_OPTIONS} />
                                <SelectField label="Sudut Kamera" value={environment.cameraAngle} onChange={(e) => handleUpdateEnvironment('cameraAngle', e.target.value)} options={CAMERA_ANGLE_OPTIONS} />
                                <SelectField label="Tipe Pengambilan Gambar" value={environment.shotType} onChange={(e) => handleUpdateEnvironment('shotType', e.target.value)} options={SHOT_TYPE_OPTIONS} />
                                <SelectField label="Gerakan Kamera" value={environment.cameraMovement} onChange={(e) => handleUpdateEnvironment('cameraMovement', e.target.value)} options={CAMERA_MOVEMENT_OPTIONS} />
                                <TextAreaField label="Negative Prompt" value={environment.negativePrompt} onChange={(e) => handleUpdateEnvironment('negativePrompt', e.target.value)} placeholder="e.g., blurry, low quality" />
                            </Section>
                        </>
                    ) : (
                        <>
                             {/* Image to Video Inputs */}
                             <Section title="Pengaturan Gambar (Image Settings)">
                                <InputField label="Gaya Visual (Style) [IMG2VID: ...]" value={environment.style} onChange={(e) => handleUpdateEnvironment('style', e.target.value)} placeholder="e.g., Cinematic" />
                                <InputField label="Aspek Rasio" value={imgAspectRatio} onChange={(e) => setImgAspectRatio(e.target.value)} placeholder="e.g., Tetap (Sesuai Gambar), 16:9, 9:16" />
                                <TextAreaField label="Negative Prompt" value={environment.negativePrompt} onChange={(e) => handleUpdateEnvironment('negativePrompt', e.target.value)} placeholder="e.g., blurry, low quality" />
                             </Section>

                             <Section title="Detail Visual (Visual Details)">
                                <TextAreaField label="Fokus (FOCUS)" value={imgFocus} onChange={(e) => setImgFocus(e.target.value)} placeholder="Deskripsikan fokus utama gambar..." rows={2} />
                                <TextAreaField label="Aksi Model (MODEL ACTION)" value={imgAction} onChange={(e) => setImgAction(e.target.value)} placeholder="Deskripsikan gerakan atau aksi model..." rows={3} />
                                
                                {/* Refactored Camera Movement Input */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-on-surface-muted mb-1">Gerakan Kamera (CAMERA MOVEMENT)</label>
                                    <div className="flex flex-col gap-2">
                                        <select 
                                            value={imgCameraType} 
                                            onChange={(e) => setImgCameraType(e.target.value)} 
                                            className="w-full bg-brand-bg border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition"
                                        >
                                            {SHOT_TYPE_OPTIONS.map((opt, index) => {
                                                const optionValue = typeof opt === 'string' ? opt : opt.value;
                                                const optionLabel = typeof opt === 'string' ? opt : `${opt.value} - ${opt.description}`;
                                                return <option key={index} value={optionValue}>{optionLabel}</option>
                                            })}
                                        </select>
                                        <textarea 
                                            value={imgCameraDetail} 
                                            onChange={(e) => setImgCameraDetail(e.target.value)} 
                                            placeholder="Detail gerakan kamera tambahan (opsional)... e.g., perlahan zoom in ke wajah" 
                                            rows={2} 
                                            className="w-full bg-brand-bg border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition" 
                                        />
                                    </div>
                                </div>

                                <InputField label="Background" value={imgBackground} onChange={(e) => setImgBackground(e.target.value)} placeholder="e.g., Berubah natural mengikuti gerakan model." />
                             </Section>

                             <Section title="Dialog (Script)" actions={<button onClick={handleAddImgDialogue} className="bg-primary hover:bg-primary-variant text-white font-bold py-2 px-4 rounded transition-colors">Tambah Baris</button>}>
                                {imgDialogues.map((d, i) => (
                                    <div key={d.id} className="flex items-start gap-4 mb-3 p-3 bg-brand-bg rounded-lg border border-border-color">
                                        <div className="py-2 px-3 bg-surface rounded text-sm font-bold text-on-surface-muted">SPEAKER</div>
                                        <textarea value={d.text} onChange={(e) => handleUpdateImgDialogue(d.id, e.target.value)} placeholder="Teks yang diucapkan..." rows={2} className="flex-grow bg-surface border border-border-color rounded-md p-2 focus:ring-2 focus:ring-primary focus:border-primary transition" />
                                        <button onClick={() => handleDeleteImgDialogue(d.id)} className="text-red-500 hover:text-red-400 font-bold py-1 px-3 self-center">Hapus</button>
                                    </div>
                                ))}
                                {imgDialogues.length === 0 && <p className="text-on-surface-muted">Belum ada dialog.</p>}
                             </Section>
                        </>
                    )}
                </div>

                {/* Outputs Column */}
                <div className="sticky top-8 self-start">
                    <h2 className="text-2xl font-bold mb-4 text-center text-white">Hasil Prompt ({activeTab === 'text-to-video' ? 'Text' : 'Image'})</h2>
                    <OutputBox title="Bahasa Indonesia" content={promptIndo} />
                    <OutputBox title="Bahasa Inggris" content={promptEng} />
                    <OutputBox title="JSON" content={promptJson} />
                </div>
            </div>
        </div>
    );
}
