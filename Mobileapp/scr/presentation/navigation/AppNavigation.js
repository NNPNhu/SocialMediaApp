import { NavigationContainer } from "@react-navigation/native"
import { createStackNavigator } from "@react-navigation/stack"
import  LogIn  from "../pages/LogIn";
import { RegisterScreen } from "../pages/Register";
import { HomeScreen } from "../pages/Home";
import UserProfile from "../pages/Profile";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NotificationScreen } from "../pages/notification";
import StatisticsScreen from "..pages/Statistical";
import Icon from 'react-native-vector-icons/FontAwesome'
import { createDrawerNavigator } from "@react-navigation/drawer";
import Posts, { Post } from "../pages/Post";
import ResetPasswordTimeScreen from "..pages/ResetTime";
import AdminScreen from "..pages/Admin";



const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

export const AppNavigation = () => {
    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="auth" component={AuthNavigation} />
                <Stack.Screen name="inapp" component={InapNavigation} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
const AuthNavigation = () => {
    return (
        < Stack.Navigator>
            <Stack.Screen name="LogIn" component={LogIn} />
            <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>

    );
}

const InapNavigation = () => {
    return (
        
        <Drawer.Navigator>
            <Drawer.Screen name='Home' component={HomeScreen} />
            <Drawer.Screen name='Profile' component={UserProfile} />
            <Drawer.Screen name='Notification' component={NotificationScreen} />
            <Drawer.Screen name='Post' component={Post} />
            <Drawer.Screen name='LogOut' component={LogIn} />
            <Drawer.Screen name='Statistic' component={StatisticsScreen} />
            
            <Drawer.Screen name='Admin' component={AdminScreen} />

            <Drawer.Screen name='ResetPasswordTime' component={ResetPasswordTimeScreen} />

        </Drawer.Navigator>

    );
}
