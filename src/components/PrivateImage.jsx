import React, { useEffect, useState } from 'react';
import { Image, Linking, Text, View } from 'react-native';
import { C, s } from '../theme/index';
import { downloadFeatureFile } from '../lib/featureFiles';
import { requirementDownload } from '../lib/requirements';
import { Btn } from './Btn';
import { Icon } from './Icon';
import { Tap } from './Tap';

function isImageFile(mime, filename) {
  if (mime && String(mime).toLowerCase().startsWith('image/')) return true;
  if (filename && /\.(jpe?g|png|gif|webp)$/i.test(String(filename))) return true;
  return false;
}

function PrivateImageBody({ kind, target, filename: initialName, height = 220, onReload }) {
  const [state, setState] = useState({ status: 'loading', url: '', filename: initialName || '', mime: '', error: '' });
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const loader = kind === 'requirement'
      ? requirementDownload(Number(target))
      : downloadFeatureFile(kind, Number(target));
    loader
      .then((res) => {
        if (!active) return;
        setState({
          status: 'ready',
          url: res?.url || '',
          filename: res?.filename || initialName || 'Attached file',
          mime: res?.mime || '',
          error: res?.url ? '' : 'File URL could not be generated.',
        });
      })
      .catch((cause) => {
        if (!active) return;
        setState({
          status: 'error',
          url: '',
          filename: initialName || '',
          mime: '',
          error: cause instanceof Error ? cause.message : 'Could not load attached file.',
        });
      });
    return () => { active = false; };
  }, [kind, target, initialName]);

  const openUrl = async () => {
    if (!state.url) return;
    try {
      await Linking.openURL(state.url);
    } catch {
      onReload?.();
    }
  };

  if (state.status === 'loading') {
    return (
      <View style={{ paddingVertical: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: C.surface2 }}>
        <Text style={s.muted}>Loading attachment…</Text>
      </View>
    );
  }

  if (state.status === 'error' || !state.url) {
    return (
      <View style={{ gap: 8 }}>
        <Text style={s.err}>⚠ {state.error || 'Could not load attachment.'}</Text>
        <Btn small variant="ghost" icon="refresh-cw" label="Retry" onPress={onReload} />
      </View>
    );
  }

  const showImg = isImageFile(state.mime, state.filename) && !imgFailed;

  return (
    <View style={{ gap: 8 }}>
      {showImg ? (
        <Tap label={`Open ${state.filename}`} onPress={openUrl}>
          <Image
            source={{ uri: state.url }}
            style={{ width: '100%', height, borderRadius: 12, backgroundColor: C.surface2 }}
            resizeMode="contain"
            onError={() => setImgFailed(true)}
          />
        </Tap>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line }}>
        <Icon name={isImageFile(state.mime, state.filename) ? 'image' : 'paperclip'} size={15} color={C.navy} />
        <Text style={{ flex: 1, color: C.navy, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>
          {state.filename || 'Attached file'}
        </Text>
        <Tap label={`Download ${state.filename || 'file'}`} onPress={openUrl} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
          <Icon name="download" size={14} color={C.primary} />
          <Text style={{ color: C.primary, fontSize: 12.5, fontWeight: '700' }}>Open</Text>
        </Tap>
      </View>
      {imgFailed ? (
        <Btn small variant="ghost" icon="refresh-cw" label="Reload preview" onPress={onReload} />
      ) : null}
    </View>
  );
}

export function PrivateImage({ kind, target, filename, height = 220 }) {
  const [attempt, setAttempt] = useState(0);
  if (!target || Number(target) <= 0) return null;
  return (
    <PrivateImageBody
      key={`${kind}:${target}:${attempt}`}
      kind={kind}
      target={target}
      filename={filename}
      height={height}
      onReload={() => setAttempt((n) => n + 1)}
    />
  );
}
