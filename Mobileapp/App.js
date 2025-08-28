import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import HomeScreen from "./scr/presentation/pages/Home";
import PostScreen from "./scr/presentation/pages/Post";
import UserProfile from "./scr/presentation/pages/Profile";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import LogIn from "./scr/presentation/pages/LogIn";
import MyUserReducer from "./scr/data/MyUserReducers";
import { useContext, useReducer } from "react";
import { Icon } from "react-native-paper";
import { MyDispatchContext, MyUserContext, MyUserProvider } from "./scr/data/MyUserContext";
import RegisterScreen from "./scr/presentation/pages/Register";
import NotificationScreen from "./scr/presentation/pages/notification";

import AdminScreen from "./scr/presentation/pages/Admin";

import StatisticsScreen from "./scr/presentation/pages/Statistical";
import ResetPasswordTimeScreen from "./scr/presentation/pages/ResetTime";

import SurveyScreen from "./scr/presentation/pages/Survey";

const Stack = createNativeStackNavigator();

const StackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" component={HomeScreen} options={{ title: 'Màn hình chính' }} />
      <Stack.Screen name="post" component={PostScreen} />
      <Stack.Screen name="profile" component={UserProfile} />
    </Stack.Navigator>
  );
}

const Tab = createBottomTabNavigator();
const TabNavigator = () => {
  const user = useContext(MyUserContext);
  console.log(user);
  // console.log("là super"+user.is_superuser );

  return (
    <Tab.Navigator>
      <Tab.Screen name="index" component={StackNavigator} options={{ title: 'Màn hình chính', tabBarIcon: () => <Icon source="home-account" size={20} /> }} />
      {user === null ? (
        <>
          {/* Nếu không có người dùng, hiển thị đăng nhập và đăng ký */}
          <Tab.Screen
            name="register"
            component={RegisterScreen}
            options={{
              title: 'Đăng ký',
              tabBarIcon: () => <Icon source="account" size={20} />,
            }}
          />
          <Tab.Screen
            name="login"
            component={LogIn}
            options={{
              title: 'Đăng nhập',
              tabBarIcon: () => <Icon source="account-check" size={20} />,
            }}
          />
        </>
      ) : user.is_admin || user.is_superuser ? (
        <>

          {/* Nếu người dùng là admin hoặc superuser, hiển thị AdminScreen */}
          <Tab.Screen
            name="profile"
            component={UserProfile}
            options={{
              title: 'Tài khoản',
              tabBarIcon: () => <Icon source="account" size={20} />,
            }}
          />
          <Tab.Screen
            name="notification"
            component={NotificationScreen}
            options={{
              title: 'Thông Báo',
              tabBarIcon: () => <Icon source="bell-ring" size={20} />,
            }}
          />
           <Tab.Screen
            name="survey"
            component={SurveyScreen}
            options={{
              title: 'Khảo sát',
              tabBarIcon: () => <Icon source="clipboard-check-outline" size={20} />,
            }}
          />
          <Tab.Screen
            name="ResetPasswordTime"
            component={ResetPasswordTimeScreen}
            options={{
              title: 'Reset thời gian',
              tabBarIcon: () => <Icon source="clock" size={20} />,
            }}
          />
           <Tab.Screen
            name="statistics"
            component={StatisticsScreen}
            options={{
              title: 'Thống kê',
              tabBarIcon: () => <Icon source="chart-bar" size={20} />,
            }}
          />
          <Tab.Screen
            name="admin"
            component={AdminScreen}
            options={{
              title: 'Trang admin',
              tabBarIcon: () => <Icon source="account-cog" size={20} />,
            }}
          />
         
        </>
      ) : (
        <>
          {/* Các màn hình khác cho người dùng bình thường */}
          <Tab.Screen
            name="profile"
            component={UserProfile}
            options={{
              title: 'Tài khoản',
              tabBarIcon: () => <Icon source="account" size={20} />,
            }}
          />
          <Tab.Screen
            name="notification"
            component={NotificationScreen}
            options={{
              title: 'Thông Báo',
              tabBarIcon: () => <Icon source="bell-ring" size={20} />,
            }}
          />
          <Tab.Screen
            name="posts-pr"
            component={PostScreen}
            options={{
              title: 'Đăng bài',
              tabBarIcon: () => <Icon source="credit-card-plus-outline" size={20} />,
            }}
          />
          <Tab.Screen
            name="survey"
            component={SurveyScreen}
            options={{
              title: 'Khảo sát',
              tabBarIcon: () => <Icon source="clipboard-check-outline" size={20} />,
            }}
          />
          <Tab.Screen
            name="statistics"
            component={StatisticsScreen}
            options={{
              title: 'Thống kê',
              tabBarIcon: () => <Icon source="chart-bar" size={20} />,
            }}
          />

        </>
        
      )}
     


    </Tab.Navigator>
  );
}


export default function App() {
  return (
    <MyUserProvider>
      <NavigationContainer>
        <TabNavigator />
      </NavigationContainer>
    </MyUserProvider>
  )
}