import { Image } from 'expo-image';
import { useVideoPlayer, type VideoThumbnail } from 'expo-video';
import { useEffect, useState } from 'react';
import type { ImageStyle, StyleProp } from 'react-native';

type VideoFrameThumbnailProps = {
  uri: string;
  style: StyleProp<ImageStyle>;
};

export function VideoFrameThumbnail({ uri, style }: VideoFrameThumbnailProps) {
  const player = useVideoPlayer(uri);
  const [thumbnail, setThumbnail] = useState<VideoThumbnail | null>(null);

  useEffect(() => {
    let active = true;
    player
      .generateThumbnailsAsync(0.2, { maxWidth: 480, maxHeight: 640 })
      .then(([result]) => {
        if (active) setThumbnail(result ?? null);
      })
      .catch(() => {
        if (active) setThumbnail(null);
      });

    return () => {
      active = false;
    };
  }, [player]);

  return thumbnail ? <Image source={thumbnail} style={style} contentFit="cover" /> : null;
}
