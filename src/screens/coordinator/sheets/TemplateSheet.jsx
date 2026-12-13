import React from 'react';
import { Btn, Field, Notice, Sheet } from '../../../components/index';
import { useForm } from '../../../hooks/useForm';

export function TemplateSheet({ kind, item, onClose, onSave }) {
  const f = useForm({ title: item ? item.title : '', info: item ? item.info : '' });
  const go = (extra, msg) => {
    if (!f.v.title.trim()) { f.setE({ title: 'Title is required.' }); return; }
    onSave({ ...(item || {}), ...f.v, ...extra }, msg);
  };
  const isReq = kind === 'req';
  return (
    <Sheet title={`${item ? 'Edit' : 'New'} ${isReq ? 'requirement' : 'report'} template`} onClose={onClose}
      footer={isReq ? (<><Btn label={item ? `Save as version ${item.ver + 1}` : 'Create template'} onPress={() => go(item ? { ver: item.ver + 1 } : {}, 'Requirement template saved.')} />
        {item ? <Btn variant="ghost" icon="archive" label={item.archived ? 'Restore' : 'Archive'} onPress={() => go({ archived: !item.archived }, item.archived ? 'Template restored.' : 'Template archived.')} /> : null}</>)
        : (<><Btn label="Publish" onPress={() => go({ status: 'published' }, 'Report template published.')} /><Btn variant="ghost" label="Save as draft" onPress={() => go({ status: 'draft' }, 'Draft saved.')} /></>)}>
      {item && isReq ? <Notice icon="layers">Saving creates a new version. Earlier versions stay on record.</Notice> : null}
      <Field label="Title" value={f.v.title} onChangeText={f.set('title')} error={f.e.title} />
      <Field label="Instructions" multiline value={f.v.info} onChangeText={f.set('info')} />
    </Sheet>
  );
}
