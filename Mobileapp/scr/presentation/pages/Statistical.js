import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const StatisticsScreen = () => {
  const url = "http://192.168.1.6:8000/statistics/"; 

  return (
    <View style={{ flex: 1 }}>
      <WebView 
        source={{ uri: url }} 
        style={styles.webview} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  webview: {
    flex: 1,
  },
});

export default StatisticsScreen;
