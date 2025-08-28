import { List } from "react-native-paper";
import { TouchableOpacity, Image } from "react-native";
import { useNavigation } from "@react-navigation/native";
import moment from "moment";
import { styles } from "../../../styles";

const Item = ({item, routeName, params}) => {
    const nav = useNavigation();

    return <List.Item key={item.id} title={item.subject}  description={item.created_date && moment(item.created_date).fromNow()}
                        left={props => <TouchableOpacity onPress={() => nav.navigate(routeName, params)}>
                                    <Image source={{uri: item.image}} style={styles.box} /></TouchableOpacity>} />;
}

export default Item;