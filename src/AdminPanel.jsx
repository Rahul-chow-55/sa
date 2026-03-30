import React, { useState, useEffect } from 'react';
import * as api from './services/api';
import { locales } from './locales';

const categoryIcons = { insurance: '🛡️', pension: '👴', health: '🏥', housing: '🏠', education: '📚', employment: '💼', welfare: '🤝' };
const categoryColors = { insurance: '#E1F5FE', pension: '#FFF9C4', health: '#F8BBD0', housing: '#E8F5E9', education: '#E3F2FD', employment: '#F3E5F5', welfare: '#FFF3E0' };

function AdminPanel({ lang, onExit }) {
    const [complaints, setComplaints] = useState([]);
    const [schemes, setSchemes] = useState([]);
    const [adminTab, setAdminTab] = useState('complaints'); // 'complaints' | 'schemes'
    const [adminComplaintForm, setAdminComplaintForm] = useState({ uan: '', worker: '', issue: '', details: '' });
    const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);
    const [schemeForm, setSchemeForm] = useState({ name: '', description: '', eligibility: '', benefit: '', category: 'insurance' });
    const [isAddingScheme, setIsAddingScheme] = useState(false);
    const [loading, setLoading] = useState(true);

    const t = locales[lang];

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [complaintsData, schemesData] = await Promise.all([
                    api.getComplaints(),
                    api.getSchemes()
                ]);
                setComplaints(complaintsData);
                setSchemes(schemesData);
            } catch (err) {
                console.error("Fetch error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const handleAdminSubmitComplaint = async () => {
        if (!adminComplaintForm.uan || !adminComplaintForm.details) return alert('UAN and Details required');
        setIsAdminSubmitting(true);
        try {
            const adminData = {
                ...adminComplaintForm,
                worker: adminComplaintForm.worker || 'Direct Entry',
                status: 'pending',
                issue: adminComplaintForm.issue || adminComplaintForm.details.slice(0, 30) + '...'
            };
            await api.createComplaint(adminData);
            const updatedComplaints = await api.getComplaints();
            setComplaints(updatedComplaints);
            setAdminComplaintForm({ uan: '', worker: '', issue: '', details: '' });
            alert('Complaint logged on behalf of worker!');
        } catch (e) { alert('Failed to log'); console.error(e); }
        setIsAdminSubmitting(false);
    };

    const handleAddScheme = async () => {
        if (!schemeForm.name.trim() || !schemeForm.description.trim()) return alert('Name and description are required');
        setIsAddingScheme(true);
        try {
            await api.createScheme(schemeForm);
            const updatedSchemes = await api.getSchemes();
            setSchemes(updatedSchemes);
            setSchemeForm({ name: '', description: '', eligibility: '', benefit: '', category: 'insurance' });
        } catch (e) { alert('Failed to add scheme'); console.error(e); }
        setIsAddingScheme(false);
    };

    const deleteScheme = async (id) => {
        if (!confirm('Delete this scheme?')) return;
        try {
            await api.deleteScheme(id);
            setSchemes(prev => prev.filter(s => (s._id || s.id) !== id));
        } catch (e) { console.error(e); }
    };

    const resolveComplaint = async (id) => {
        try {
            await api.resolveComplaint(id);
            setComplaints(prev => prev.map(c => (c._id || c.id) === id ? { ...c, status: 'resolved' } : c));
        } catch (err) { console.error(err); }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Admin Panel...</div>;

    return (
        <div className="screen active" style={{ overflowY: 'auto' }}>
            <div className="screen-body">
                <div style={{ marginBottom: '24px', marginTop: '40px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button className="back-btn" onClick={onExit} style={{ background: '#F1F5F9', color: '#1a1a1a', border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                    </button>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#1a1a1a' }}>{t.admin_title} 🛡</h2>
                        <p style={{ opacity: 0.6, margin: '4px 0', fontSize: '14px', fontWeight: 500 }}>Volunteer Management Hub</p>
                    </div>
                </div>

                {/* Admin Stats Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '8px' }}>
                    <div className="card" style={{ textAlign: 'center', padding: '16px 8px', background: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                        <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#0F6E56' }}>{complaints.length}</h3>
                        <p className="section-label" style={{ margin: 0, fontSize: '9px' }}>Total</p>
                    </div>
                    <div className="card" style={{ textAlign: 'center', padding: '16px 8px', background: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                        <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#cc0000' }}>{complaints.filter(c => c.status === 'pending').length}</h3>
                        <p className="section-label" style={{ margin: 0, fontSize: '9px' }}>Pending</p>
                    </div>
                    <div className="card" style={{ textAlign: 'center', padding: '16px 8px', background: '#fff', border: '1px solid rgba(0,0,0,0.03)' }}>
                        <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#534AB7' }}>{schemes.length}</h3>
                        <p className="section-label" style={{ margin: 0, fontSize: '9px' }}>Live</p>
                    </div>
                </div>

                {/* Admin Tab Navigation */}
                <div style={{ display: 'flex', background: '#E2E8F0', padding: '4px', borderRadius: '16px', marginBottom: '4px', gridColumn: '1 / -1' }}>
                    <button 
                        onClick={() => setAdminTab('complaints')} 
                        style={{ 
                            flex: 1, padding: '10px', borderRadius: '12px', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer', outline: 'none',
                            background: adminTab === 'complaints' ? '#fff' : 'transparent', 
                            color: adminTab === 'complaints' ? '#0F6E56' : '#64748B',
                            boxShadow: adminTab === 'complaints' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                            transition: '0.2s'
                        }}
                    >
                        📋 {lang === 'te' ? 'ఫిర్యాదులు' : 'Complaints'}
                    </button>
                    <button 
                        onClick={() => setAdminTab('schemes')} 
                        style={{ 
                            flex: 1, padding: '10px', borderRadius: '12px', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer', outline: 'none',
                            background: adminTab === 'schemes' ? '#fff' : 'transparent', 
                            color: adminTab === 'schemes' ? '#0F6E56' : '#64748B',
                            boxShadow: adminTab === 'schemes' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                            transition: '0.2s'
                        }}
                    >
                        🏛️ {lang === 'te' ? 'పథకాలు' : 'Schemes'}
                    </button>
                </div>

                {/* COMPLAINTS TAB */}
                {adminTab === 'complaints' && (
                    <>
                        <div className="card" style={{ marginBottom: '8px', background: '#FFFFFF', border: '1px solid #E1F5EE', gridColumn: '1 / -1' }}>
                            <p className="section-label" style={{ marginBottom: '16px', color: '#0F6E56', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '18px' }}>📝</span> {lang === 'te' ? 'ఫీల్డ్ ఎంట్రీ' : 'Field Entry Tool'}
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                                <input type="text" placeholder="Worker UAN" value={adminComplaintForm.uan} onChange={e => setAdminComplaintForm({ ...adminComplaintForm, uan: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '13px', outline: 'none', background: '#F8FAFC' }} />
                                <input type="text" placeholder="Worker Name" value={adminComplaintForm.worker} onChange={e => setAdminComplaintForm({ ...adminComplaintForm, worker: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '13px', outline: 'none', background: '#F8FAFC' }} />
                            </div>
                            <textarea placeholder="Write problem details here..." value={adminComplaintForm.details} onChange={e => setAdminComplaintForm({ ...adminComplaintForm, details: e.target.value })} rows={3} style={{ width: '100%', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0', fontSize: '13px', marginBottom: '12px', outline: 'none', background: '#F8FAFC', resize: 'none' }} />
                            <button className="cta-btn" onClick={handleAdminSubmitComplaint} disabled={isAdminSubmitting} style={{ margin: 0, width: '100%', borderRadius: '14px' }}>
                                {isAdminSubmitting ? '...' : (lang === 'te' ? 'సమర్పించండి' : 'Post Progress Update')}
                            </button>
                        </div>

                        <p className="section-label" style={{ marginBottom: '4px', gridColumn: '1 / -1' }}>{lang === 'te' ? 'కార్మికుల ఫిర్యాదులు' : 'Pending Redressal'}</p>
                        {complaints.map(c => (
                            <div className="card" key={c._id || c.id} style={{ borderLeft: c.status === 'pending' ? '6px solid #cc0000' : '6px solid #0F6E56', padding: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                    <p className="card-title" style={{ fontSize: '15px' }}>{c.issue}</p>
                                    <span style={{ fontSize: '10px', color: '#888', fontWeight: 600 }}>{c.date || 'Today'}</span>
                                </div>
                                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: '1.5' }}>"{c.details}"</p>
                                <div style={{ marginTop: '16px', padding: '8px 12px', background: '#F8FAFC', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#475569' }}>UAN: {c.uan}</span>
                                    {c.status === 'pending' && <button style={{ background: '#0F6E56', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 6px rgba(15,110,86,0.1)' }} onClick={() => resolveComplaint(c._id || c.id)}>RESOLVE ✓</button>}
                                </div>
                            </div>
                        ))}
                    </>
                )}

                {/* SCHEMES TAB */}
                {adminTab === 'schemes' && (
                    <>
                        <div className="card" style={{ border: '1.5px dashed rgba(15, 110, 86, 0.2)', background: 'linear-gradient(to bottom, #FAFFFE, #fff)', gridColumn: '1 / -1' }}>
                            <p className="section-label" style={{ marginBottom: '16px', color: '#0F6E56' }}>➕ {lang === 'te' ? 'కొత్త పథకం' : 'Post New Scheme'}</p>
                            <input type="text" placeholder="Scheme Title" value={schemeForm.name} onChange={e => setSchemeForm({ ...schemeForm, name: e.target.value })} style={{ width: '100%', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0', fontSize: '14px', marginBottom: '10px', outline: 'none' }} />
                            <textarea placeholder="Description" value={schemeForm.description} onChange={e => setSchemeForm({ ...schemeForm, description: e.target.value })} rows={2} style={{ width: '100%', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0', fontSize: '14px', marginBottom: '10px', outline: 'none' }} />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                                <input type="text" placeholder="Eligibility" value={schemeForm.eligibility} onChange={e => setSchemeForm({ ...schemeForm, eligibility: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '13px', outline: 'none' }} />
                                <select value={schemeForm.category} onChange={e => setSchemeForm({ ...schemeForm, category: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '13px', outline: 'none', background: '#fff' }}>
                                    <option value="insurance">Insurance</option>
                                    <option value="pension">Pension</option>
                                    <option value="health">Health</option>
                                    <option value="employment">Employment</option>
                                </select>
                            </div>
                            <button className="cta-btn" onClick={handleAddScheme} disabled={isAddingScheme} style={{ margin: 0, width: '100%' }}>{isAddingScheme ? '...' : '✅ Publish Scheme'}</button>
                        </div>

                        {schemes.map(s => (
                            <div className="card" key={s._id || s.id} style={{ border: '1px solid rgba(0,0,0,0.05)', padding: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <p style={{ fontSize: '10px', fontWeight: 700, color: '#0F6E56', textTransform: 'uppercase', marginBottom: '4px' }}>{s.category}</p>
                                        <p className="card-title" style={{ fontSize: '16px' }}>{categoryIcons[s.category]} {s.name}</p>
                                        <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 10px' }}>{s.description}</p>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <span style={{ fontSize: '10px', padding: '4px 8px', background: '#F1F5F9', borderRadius: '6px', fontWeight: 600 }}>{s.eligibility}</span>
                                        </div>
                                    </div>
                                    <button onClick={() => deleteScheme(s._id || s.id)} style={{ background: '#FFEBEB', border: 'none', borderRadius: '10px', padding: '8px', cursor: 'pointer', transition: '0.2s' }}>🗑️</button>
                                </div>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}

export default AdminPanel;
