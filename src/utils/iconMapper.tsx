// utils/iconMapper.ts
import React from "react";
import {
  BoxCubeIcon,
  CalenderIcon,
  GridIcon,
  HorizontaLDots,
  ListIcon,
  PageIcon,
  PieChartIcon,
  PlugInIcon,
  TableIcon,
  UserCircleIcon,
  TaskIcon,
} from "../icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBusinessTime,
  faListCheck,
  faScrewdriverWrench,
  faPeopleGroup,
  faUserGear,
  faPeopleRoof,
  faPeopleCarryBox,
  faPersonShelter,
  faClockRotateLeft,
  faBuildingUser,
  faPenToSquare,
  faObjectGroup,
  faWrench,
  faKeyboard,
  faShapes,
  faNewspaper,
  faWallet,
  faTruckFast,
  faChartLine,
  faClock,
  faBuildingCircleCheck,
  faSwatchbook,
  faGrip,
} from "@fortawesome/free-solid-svg-icons";

export const getIconComponent = (iconName?: string): React.ReactNode => {
  const faIconMap: Record<string, any> = {
    faBusinessTime,
    faListCheck,
    faScrewdriverWrench,
    faPeopleGroup,
    faUserGear,
    faPeopleRoof,
    faPeopleCarryBox,
    faPersonShelter,
    faClockRotateLeft,
    faBuildingUser,
    faPenToSquare,
    faObjectGroup,
    faWrench,
    faKeyboard,
    faShapes,
    faNewspaper,
    faWallet,
    faTruckFast,
    faChartLine,
    faClock,
    faBuildingCircleCheck,
    faSwatchbook,
    faGrip,
  };

  const iconMap: Record<string, React.ReactNode> = {
    GridIcon: <GridIcon />,
    CalenderIcon: <CalenderIcon />,
    UserCircleIcon: <UserCircleIcon />,
    ListIcon: <ListIcon />,
    TableIcon: <TableIcon />,
    PageIcon: <PageIcon />,
    PieChartIcon: <PieChartIcon />,
    BoxCubeIcon: <BoxCubeIcon />,
    PlugInIcon: <PlugInIcon />,
    HorizontaLDots: <HorizontaLDots />,
    TaskIcon: <TaskIcon />,
  };

  if (!iconName) return <HorizontaLDots />;
  if (iconMap[iconName]) return iconMap[iconName];
  if (faIconMap[iconName])
    return <FontAwesomeIcon icon={faIconMap[iconName]} />;
  return <HorizontaLDots />;
};
