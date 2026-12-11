import { useVideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { Pressable, View } from 'react-native';

import { Card, Icon, IconButton, Text } from '@/shared/components';
import { formatDuration } from '@/shared/utils/format';

type AudioMiniPlayerProps = {
  uri: string;
  title: string;
  quality: string | null;
};

export function AudioMiniPlayer({ uri, title, quality }: AudioMiniPlayerProps) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 0.5;
    instance.play();
  });
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    const playingSubscription = player.addListener('playingChange', (event) => {
      setPlaying(event.isPlaying);
    });
    const timeSubscription = player.addListener('timeUpdate', (event) => {
      setCurrentTime(event.currentTime);
      setDuration(player.duration);
    });

    return () => {
      playingSubscription.remove();
      timeSubscription.remove();
    };
  }, [player]);

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
  const seek = (event: GestureResponderEvent) => {
    if (duration <= 0 || trackWidth <= 0) return;
    const fraction = Math.max(0, Math.min(event.nativeEvent.locationX / trackWidth, 1));
    player.seekBy(fraction * duration - player.currentTime);
  };

  return (
    <Card className="w-full gap-5 p-5">
      <View className="items-center gap-2">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900">
          <Icon name="audiotrack" size={32} />
        </View>
        <Text variant="heading" numberOfLines={2} className="text-center">
          {title}
        </Text>
        {quality ? (
          <Text variant="caption" tone="muted">
            {quality}
          </Text>
        ) : null}
      </View>

      <View className="gap-2">
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Progreso del audio"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          disabled={duration <= 0}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
          onPress={seek}
          className="justify-center py-2"
        >
          <View className="h-1.5 overflow-hidden rounded-full bg-outline dark:bg-outline-dark">
            <View className="h-full bg-primary-500" style={{ width: `${progress * 100}%` }} />
          </View>
        </Pressable>
        <View className="flex-row justify-between">
          <Text variant="caption" tone="muted">
            {formatDuration(currentTime) || '00:00'}
          </Text>
          <Text variant="caption" tone="muted">
            {formatDuration(duration) || '00:00'}
          </Text>
        </View>
      </View>

      <View className="items-center">
        <IconButton
          icon={playing ? 'pause' : 'play-arrow'}
          size={56}
          accessibilityLabel={playing ? 'Pausar audio' : 'Reproducir audio'}
          onPress={() => (player.playing ? player.pause() : player.play())}
        />
      </View>
    </Card>
  );
}
