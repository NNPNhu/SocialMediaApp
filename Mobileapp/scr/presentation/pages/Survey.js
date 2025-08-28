import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, Button } from 'react-native';
import API, {endpoints, authApis} from '../../data/API';

const SurveyScreen = ({ navigation, token }) => {
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Kiểm tra nếu token có tồn tại thì lấy surveys
    if (token) {
      fetchSurveys(token);
    }
  }, [token]);

  // Hàm để lấy danh sách surveys từ API
  const fetchSurveys = async (token) => {
    try {
      const API = authApis(token);  // Tạo instance API với token
      const response = await API.get('/surveys');  // Gọi API với GET
      setSurveys(response.data);  // Cập nhật dữ liệu surveys
      setLoading(false);
    } catch (err) {
      setError('Failed to load surveys');
      setLoading(false);
      console.error("Error fetching surveys:", err);
    }
  };

  const handleSurveySelect = (surveyId) => {
    navigation.navigate('SurveyDetails', { surveyId });
  };

  if (loading) {
    return <Text>Loading...</Text>;
  }

  if (error) {
    return <Text>{error}</Text>;
  }

  return (
    <View>
      <Text>Danh sách khảo sát:</Text>
      <FlatList
        data={surveys}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View>
            <Button title={item.title} onPress={() => handleSurveySelect(item.id)} />
          </View>
        )}
      />
    </View>
  );
};

export default SurveyScreen;
