import { useState, useEffect } from 'react';

const API_BASE = "http://localhost:5000/api";

export default function AdminPanel({ posts, projects, siteContent, refresh, close }) {
  const [tab, setTab] = useState('content'); 
  const [editingPost, setEditingPost] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [localContent, setLocalContent] = useState(siteContent);

  useEffect(() => {
    setLocalContent(siteContent);
  }, [siteContent]);

  const handleLocalChange = (key, value) => {
    setLocalContent(prev => ({ ...prev, [key]: value }));
  };

  const saveSiteConfig = () => {
    fetch(`${API_BASE}/content`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(localContent)
    }).then(() => {
      refresh();
      alert("System Configuration Updated.");
    });
  };

  const savePost = (e) => {
    e.preventDefault();
    const form = e.target;
    
    // Only send the ID if we are actually editing an existing post
    const postData = {
      id: editingPost ? editingPost.id : null, 
      title: form.title.value,
      date: form.date.value,
      desc: form.desc.value,
      content: form.content.value
    };

    fetch(`${API_BASE}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(postData)
    }).then((res) => {
      if (res.ok) {
        setEditingPost(null);
        form.reset();
        refresh();
        alert("Log successfully published.");
      } else {
        alert("Error saving log.");
      }
    });
  };

  const saveProject = (e) => {
    e.preventDefault();
    const form = e.target;
    const projectData = {
      id: editingProject ? editingProject.id : null,
      title: form.title.value,
      name: form.name.value,
      video_file: form.video_file.value,
      short_desc: form.short_desc.value,
      long_desc: form.long_desc.value,
      playable: form.playable.checked
    };

    fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(projectData)
    }).then((res) => {
      if (res.ok) {
        setEditingProject(null);
        form.reset();
        refresh();
        alert("Project successfully saved.");
      } else {
        alert("Error saving project.");
      }
    });
  };

  const deletePost = (id) => {
    if (window.confirm("Permanently delete this entry?")) {
      fetch(`${API_BASE}/posts/${id}`, {
        method: 'DELETE'
      }).then(() => refresh());
    }
  };

  const deleteProject = (id) => {
    if (window.confirm("Permanently delete this project?")) {
      fetch(`${API_BASE}/projects/${id}`, {
        method: 'DELETE'
      }).then(() => refresh());
    }
  };

  return (
    <div className="admin-overlay">
      <div className="admin-window-large">
        <div className="admin-master-sidebar">
          <div className="admin-logo">Hearthfire_OS</div>
          <button className={`nav-btn ${tab === 'content' ? 'active' : ''}`} onClick={() => setTab('content')}>
             Site Configuration
          </button>
          <button className={`nav-btn ${tab === 'posts' ? 'active' : ''}`} onClick={() => { setTab('posts'); setEditingPost(null); }}>
             Developer Logs
          </button>
          <button className={`nav-btn ${tab === 'projects' ? 'active' : ''}`} onClick={() => { setTab('projects'); setEditingProject(null); }}>
             Projects
          </button>
          <div style={{ flex: 1 }}></div>
          <button className="nav-btn logout" onClick={close}>Terminate Session</button>
        </div>
      
        <div className="admin-workspace">
          {tab === 'content' && (
            <div className="admin-cms-editor">
              <div className="editor-header-sticky">
                <div>
                  <h2 style={{ color: 'white', margin: 0 }}>Site Configuration</h2>
                  <p style={{ color: '#888', fontSize: '0.85rem' }}>Changes will apply once you Save.</p>
                </div>
                <button className="btn-save-main" onClick={saveSiteConfig}>Save and Update Site</button>
              </div>
              
              <div className="cms-scroll-area">
                <div className="cms-section">
                  <h4 className="cms-section-title">Navigation Buttons</h4>
                  <div className="cms-grid">
                    {['navAbout', 'navProjects', 'navUpdates', 'navContact'].map(key => (
                      <div key={key} className="cms-field">
                        <label>{key.replace('nav', '')}</label>
                        <input type="text" value={localContent[key] || ''} onChange={(e) => handleLocalChange(key, e.target.value)} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="cms-section">
                  <h4 className="cms-section-title">3D Menu Hover Descriptions</h4>
                  <div className="cms-grid">
                    {['descAbout', 'descProjects', 'descUpdates', 'descContact'].map(key => (
                      <div key={key} className="cms-field">
                        <label>{key.replace('desc', '')} Tooltip</label>
                        <input type="text" value={localContent[key] || ''} onChange={(e) => handleLocalChange(key, e.target.value)} />
                      </div>
                    ))}
                  </div>
                </div>



                <div className="cms-section">
                  <h4 className="cms-section-title">About Section Content</h4>
                  <div className="cms-field">
                    <label>Title 1</label>
                    <input type="text" value={localContent.aboutTitle || ''} onChange={(e) => handleLocalChange('aboutTitle', e.target.value)} />
                  </div>
                  <div className="cms-field" style={{ marginTop: '10px' }}>
                    <label>Description 1</label>
                    <textarea rows="4" value={localContent.aboutDesc || ''} onChange={(e) => handleLocalChange('aboutDesc', e.target.value)} />
                  </div>
                  <div className="cms-field">
                    <label>Title 2</label>
                    <input type="text" value={localContent.aboutTitle2 || ''} onChange={(e) => handleLocalChange('aboutTitle2', e.target.value)} />
                  </div>
                  <div className="cms-field" style={{ marginTop: '10px' }}>
                    <label>Description 2</label>
                    <textarea rows="4" value={localContent.aboutDesc2 || ''} onChange={(e) => handleLocalChange('aboutDesc2', e.target.value)} />
                  </div>
                  <div className="cms-field">
                    <label>Title 3</label>
                    <input type="text" value={localContent.aboutTitle3 || ''} onChange={(e) => handleLocalChange('aboutTitle3', e.target.value)} />
                  </div>
                  <div className="cms-field" style={{ marginTop: '10px' }}>
                    <label>Description 3</label>
                    <textarea rows="4" value={localContent.aboutDesc3 || ''} onChange={(e) => handleLocalChange('aboutDesc3', e.target.value)} />
                  </div>
                </div>

                <div className="cms-section">
                  <h4 className="cms-section-title">Contact Section Content</h4>
                  <div className="cms-field">
                    <label>Phone Button Label</label>
                    <input type="text" value={localContent.contactPhone || ''} onChange={(e) => handleLocalChange('contactPhone', e.target.value)} />
                  </div>
                  <div className="cms-field" style={{ marginTop: '10px' }}>
                    <label>Phone Description</label>
                    <input type="text" value={localContent.descContactPhone || ''} onChange={(e) => handleLocalChange('descContactPhone', e.target.value)} />
                  </div>
                  <div className="cms-field">
                    <label>Mail Button Label</label>
                    <input type="text" value={localContent.contactMail || ''} onChange={(e) => handleLocalChange('contactMail', e.target.value)} />
                  </div>
                  <div className="cms-field" style={{ marginTop: '10px' }}>
                    <label>Mail Description</label>
                    <input type="text" value={localContent.descContactMail || ''} onChange={(e) => handleLocalChange('descContactMail', e.target.value)} />
                  </div>
                  <div className="cms-field">
                    <label>Office Button Label</label>
                    <input type="text" value={localContent.contactLocation || ''} onChange={(e) => handleLocalChange('contactLocation', e.target.value)} />
                  </div>
                  <div className="cms-field" style={{ marginTop: '10px' }}>
                    <label>Office Description</label>
                    <input type="text" value={localContent.descContactLocation || ''} onChange={(e) => handleLocalChange('descContactLocation', e.target.value)} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'posts' && (
            <div className="admin-blog-manager">
              <div className="admin-sub-sidebar">
                <div style={{ padding: '20px', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ color: 'white', margin: 0 }}>Existing Logs</h3>
                  <button className="btn-new" onClick={() => setEditingPost(null)}>+</button>
                </div>
                <div className="admin-post-list">
                  {posts.map(post => (
                    <div key={post.id} className={`admin-post-item ${editingPost?.id === post.id ? 'active' : ''}`} onClick={() => setEditingPost(post)}>
                      <h4>{post.title}</h4>
                      <span>{post.date}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-editor">
                <div className="editor-top">
                  <h3 style={{ color: 'white', margin: 0 }}>{editingPost ? 'Edit Log Entry' : 'Create New Log'}</h3>
                  {editingPost && (
                    <button type="button" className="btn-delete" onClick={() => deletePost(editingPost.id)}>Delete Log</button>
                  )}
                </div>

                <form onSubmit={savePost} key={editingPost?.id || 'new'} style={{ display: 'flex', flexDirection: 'column', gap: '15px', height: '100%' }}>
                  <div className="cms-grid" style={{ marginTop: 0 }}>
                    <div className="cms-field">
                      <label>Title</label>
                      <input name="title" defaultValue={editingPost?.title} placeholder="Engine Update" required />
                    </div>
                    <div className="cms-field">
                      <label>Date</label>
                      <input name="date" defaultValue={editingPost?.date || new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })} required />
                    </div>
                  </div>
                  
                  <div className="cms-field">
                    <label>Short Snippet</label>
                    <input name="desc" defaultValue={editingPost?.desc} placeholder="Brief summary..." required />
                  </div>

                  <div className="cms-field" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <label>HTML Content</label>
                    <textarea name="content" defaultValue={editingPost?.content} placeholder="<p>Details...</p>" required style={{ flex: 1, resize: 'none' }} />
                  </div>

                  <div className="admin-actions">
                    <button type="submit" className="btn-save">{editingPost ? 'Update Entry' : 'Publish to Database'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {tab === 'projects' && (
            <div className="admin-blog-manager">
              <div className="admin-sub-sidebar">
                <div style={{ padding: '20px', borderBottom: '1px solid #222', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ color: 'white', margin: 0 }}>Existing Projects</h3>
                  <button className="btn-new" onClick={() => setEditingProject(null)}>+</button>
                </div>
                <div className="admin-post-list">
                  {projects.map(project => {
                    return (
                      <div key={project.id} className={`admin-post-item ${editingProject?.id === project.id ? 'active' : ''}`} onClick={() => setEditingProject(project)}>
                        <h4>{project.title}</h4>
                        <span>{project.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="admin-editor">
                <div className="editor-top">
                  <h3 style={{ color: 'white', margin: 0 }}>{editingProject ? 'Edit Project' : 'Create New Project'}</h3>
                  {editingProject && (
                    <button type="button" className="btn-delete" onClick={() => deleteProject(editingProject.id)}>Delete Project</button>
                  )}
                </div>

                <form onSubmit={saveProject} key={editingProject?.id || 'new'} style={{ display: 'flex', flexDirection: 'column', gap: '15px', height: '100%' }}>
                  <div className="cms-grid" style={{ marginTop: 0 }}>
                    <div className="cms-field">
                      <label>Title</label>
                      <input name="title" defaultValue={editingProject?.title} placeholder="Project Title" required />
                    </div>
                    <div className="cms-field">
                      <label>Name (URL)</label>
                      <input name="name" defaultValue={editingProject?.name} placeholder="project-name" required />
                    </div>
                  </div>
                  
                  <div className="cms-field">
                    <label>Video File</label>
                    <input name="video_file" defaultValue={editingProject?.video_file} placeholder="video.mp4" required />
                  </div>

                  <div className="cms-field">
                    <label>Short Description</label>
                    <textarea name="short_desc" defaultValue={editingProject?.short_desc} placeholder="Brief description..." required rows="3"></textarea>
                  </div>

                  <div className="cms-field" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <label>Long Description (HTML)</label>
                    <textarea name="long_desc" defaultValue={editingProject?.long_desc} placeholder="<p>Details...</p>" required style={{ flex: 1, resize: 'none' }}></textarea>
                  </div>

                  <div className="cms-field">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input type="checkbox" name="playable" defaultChecked={editingProject?.playable} />
                      Playable (adds Play button)
                    </label>
                  </div>

                  <div className="admin-actions">
                    <button type="submit" className="btn-save">{editingProject ? 'Update Project' : 'Save Project'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}