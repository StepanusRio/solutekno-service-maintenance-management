import {
  ActivityType,
  AssetCondition,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
} from "@ssm/shared-types";
import * as bcrypt from "bcryptjs";
import { Asset } from "../../modules/assets/entities/asset.entity";
import { Category } from "../../modules/categories/entities/category.entity";
import { Team } from "../../modules/teams/entities/team.entity";
import { User } from "../../modules/users/entities/user.entity";
import { WorkOrderActivity } from "../../modules/work-orders/entities/work-order-activity.entity";
import { WorkOrder } from "../../modules/work-orders/entities/work-order.entity";
import AppDataSource from "../data-source";

async function seed() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DEMO_SEED !== "true"
  ) {
    throw new Error(
      "Demo seed is disabled in production. Set ALLOW_DEMO_SEED=true to override explicitly.",
    );
  }

  const seedPassword = process.env.SEED_USER_PASSWORD?.trim();
  if (!seedPassword) {
    throw new Error(
      "Missing required environment variable: SEED_USER_PASSWORD",
    );
  }

  await AppDataSource.initialize();

  try {
    await AppDataSource.transaction(async (manager) => {
      const teamRepo = manager.getRepository(Team);
      const userRepo = manager.getRepository(User);
      const categoryRepo = manager.getRepository(Category);
      const assetRepo = manager.getRepository(Asset);
      const workOrderRepo = manager.getRepository(WorkOrder);
      const activityRepo = manager.getRepository(WorkOrderActivity);

      // 1. Teams
      const teamSeeds = [
        {
          name: "HVAC & Mechanical",
          description:
            "Handles air conditioning, chillers, pumps, and mechanical systems.",
        },
        {
          name: "IT & Electrical",
          description:
            "Handles network racks, UPS units, generators, and electrical panels.",
        },
      ];

      const teamsByName = new Map<string, Team>();
      for (const item of teamSeeds) {
        let team = await teamRepo.findOne({ where: { name: item.name } });
        if (!team) {
          team = await teamRepo.save(
            teamRepo.create({ ...item, isActive: true }),
          );
        }
        teamsByName.set(item.name, team);
      }

      // 2. Seed Users (PT Prima Teknik)
      const passwordHash = await bcrypt.hash(seedPassword, 10);
      const userSeeds = [
        {
          name: "Budi Santoso (Admin)",
          email: "admin@primateknik.demo",
          role: UserRole.ADMIN,
          teamName: null,
        },
        {
          name: "Siti Rahmawati (Service Manager)",
          email: "pic@primateknik.demo",
          role: UserRole.SERVICE_MANAGER,
          teamName: null,
        },
        {
          name: "Andi Wijaya (HVAC Technician)",
          email: "tech1@primateknik.demo",
          role: UserRole.TECHNICIAN,
          teamName: "HVAC & Mechanical",
        },
        {
          name: "Rizky Pratama (IT/Elec Technician)",
          email: "tech2@primateknik.demo",
          role: UserRole.TECHNICIAN,
          teamName: "IT & Electrical",
        },
        {
          name: "Dewi Lestari (Requester)",
          email: "requester@primateknik.demo",
          role: UserRole.REQUESTER,
          teamName: null,
        },
      ];

      const usersByEmail = new Map<string, User>();
      for (const item of userSeeds) {
        let user = await userRepo.findOne({ where: { email: item.email } });
        if (!user) {
          const teamId = item.teamName
            ? (teamsByName.get(item.teamName)?.id ?? null)
            : null;
          user = await userRepo.save(
            userRepo.create({
              name: item.name,
              email: item.email,
              passwordHash,
              role: item.role,
              isActive: true,
              teamId,
            }),
          );
        }
        usersByEmail.set(item.email, user);
      }

      // 3. Categories
      const categorySeeds = [
        {
          name: "HVAC",
          description: "Heating, ventilation, and air conditioning",
        },
        {
          name: "Electrical",
          description: "Power panels, lighting, UPS, and generators",
        },
        {
          name: "IT Infrastructure",
          description: "Network switches, server racks, access points",
        },
        {
          name: "Plumbing & Facility",
          description: "Water supply, drainage, and building fixtures",
        },
      ];

      const categoriesByName = new Map<string, Category>();
      for (const item of categorySeeds) {
        let category = await categoryRepo.findOne({
          where: { name: item.name },
        });
        if (!category) {
          category = await categoryRepo.save(
            categoryRepo.create({ ...item, isActive: true }),
          );
        }
        categoriesByName.set(item.name, category);
      }

      // 4. Assets
      const assetSeeds = [
        {
          assetCode: "AST-HVAC-001",
          name: "Daikin VRV Chiller Unit A",
          categoryName: "HVAC",
          location: "Building A - Rooftop",
          condition: AssetCondition.NEEDS_MAINTENANCE,
          description: "Primary cooling unit serving Floors 1-3.",
        },
        {
          assetCode: "AST-ELC-002",
          name: "APC Smart-UPS 10kVA Rack 1",
          categoryName: "Electrical",
          location: "Building A - Server Room",
          condition: AssetCondition.OPERATIONAL,
          description: "Backup power supply for core network switches.",
        },
        {
          assetCode: "AST-IT-003",
          name: "Core Distribution Switch SW-01",
          categoryName: "IT Infrastructure",
          location: "Building A - Server Room",
          condition: AssetCondition.OPERATIONAL,
          description: "Main L3 distribution switch for office VLANs.",
        },
        {
          assetCode: "AST-FAC-004",
          name: "Booster Water Pump P-02",
          categoryName: "Plumbing & Facility",
          location: "Building B - Basement Utility",
          condition: AssetCondition.OUT_OF_SERVICE,
          description: "Secondary domestic water booster pump.",
        },
      ];

      const assetsByCode = new Map<string, Asset>();
      for (const item of assetSeeds) {
        let asset = await assetRepo.findOne({
          where: { assetCode: item.assetCode },
        });
        if (!asset) {
          asset = await assetRepo.save(
            assetRepo.create({
              assetCode: item.assetCode,
              name: item.name,
              categoryId: categoriesByName.get(item.categoryName)?.id ?? null,
              location: item.location,
              condition: item.condition,
              description: item.description,
            }),
          );
        }
        assetsByCode.set(item.assetCode, asset);
      }

      // 5. Work Orders + Activity History
      const requester = usersByEmail.get("requester@primateknik.demo")!;
      const pic = usersByEmail.get("pic@primateknik.demo")!;
      const tech1 = usersByEmail.get("tech1@primateknik.demo")!;
      const tech2 = usersByEmail.get("tech2@primateknik.demo")!;
      const now = new Date();

      const workOrderSeeds = [
        {
          workOrderNumber: "WO-2026-00001",
          subject: "AC Floor 2 Meeting Room not cooling",
          description:
            "Temperature stays at 27C despite thermostat set to 20C.",
          status: WorkOrderStatus.IN_PROGRESS,
          priority: WorkOrderPriority.HIGH,
          requesterId: requester.id,
          assigneeId: tech1.id,
          teamId: teamsByName.get("HVAC & Mechanical")!.id,
          categoryId: categoriesByName.get("HVAC")!.id,
          assetId: assetsByCode.get("AST-HVAC-001")!.id,
          dueDate: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
          resolutionSummary: null,
          resolvedAt: null,
          closedAt: null,
        },
        {
          workOrderNumber: "WO-2026-00002",
          subject: "UPS battery health warning alarm",
          description:
            "Front panel displays replace-battery indicator on Rack 1.",
          status: WorkOrderStatus.ASSIGNED,
          priority: WorkOrderPriority.CRITICAL,
          requesterId: pic.id,
          assigneeId: tech2.id,
          teamId: teamsByName.get("IT & Electrical")!.id,
          categoryId: categoriesByName.get("Electrical")!.id,
          assetId: assetsByCode.get("AST-ELC-002")!.id,
          dueDate: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000),
          resolutionSummary: null,
          resolvedAt: null,
          closedAt: null,
        },
        {
          workOrderNumber: "WO-2026-00003",
          subject: "Booster pump P-02 vibration and pressure drop",
          description: "Unusual bearing noise detected during morning rounds.",
          status: WorkOrderStatus.ON_HOLD,
          priority: WorkOrderPriority.HIGH,
          requesterId: requester.id,
          assigneeId: tech1.id,
          teamId: teamsByName.get("HVAC & Mechanical")!.id,
          categoryId: categoriesByName.get("Plumbing & Facility")!.id,
          assetId: assetsByCode.get("AST-FAC-004")!.id,
          dueDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
          resolutionSummary: null,
          resolvedAt: null,
          closedAt: null,
        },
        {
          workOrderNumber: "WO-2026-00004",
          subject: "Intermittent Wi-Fi drop in East Wing",
          description: "Users report packet loss near conference rooms.",
          status: WorkOrderStatus.OPEN,
          priority: WorkOrderPriority.MEDIUM,
          requesterId: requester.id,
          assigneeId: null,
          teamId: null,
          categoryId: categoriesByName.get("IT Infrastructure")!.id,
          assetId: assetsByCode.get("AST-IT-003")!.id,
          dueDate: null,
          resolutionSummary: null,
          resolvedAt: null,
          closedAt: null,
        },
        {
          workOrderNumber: "WO-2026-00005",
          subject: "Replace clogged condensate drain line on Chiller A",
          description: "Minor water drip near rooftop drain pan.",
          status: WorkOrderStatus.RESOLVED,
          priority: WorkOrderPriority.LOW,
          requesterId: pic.id,
          assigneeId: tech1.id,
          teamId: teamsByName.get("HVAC & Mechanical")!.id,
          categoryId: categoriesByName.get("HVAC")!.id,
          assetId: assetsByCode.get("AST-HVAC-001")!.id,
          dueDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
          resolutionSummary:
            "Flushed drain line and verified normal condensate flow.",
          resolvedAt: now,
          closedAt: null,
        },
      ];

      for (const item of workOrderSeeds) {
        const existing = await workOrderRepo.findOne({
          where: { workOrderNumber: item.workOrderNumber },
        });
        if (!existing) {
          const wo = await workOrderRepo.save(workOrderRepo.create(item));
          await activityRepo.save(
            activityRepo.create({
              workOrderId: wo.id,
              actorId: item.requesterId,
              activityType: ActivityType.CREATED,
              previousValue: null,
              newValue: WorkOrderStatus.OPEN,
              description: `Work order ${wo.workOrderNumber} created.`,
            }),
          );
          if (item.status !== WorkOrderStatus.OPEN) {
            await activityRepo.save(
              activityRepo.create({
                workOrderId: wo.id,
                actorId: item.assigneeId ?? pic.id,
                activityType:
                  item.status === WorkOrderStatus.RESOLVED
                    ? ActivityType.RESOLVED
                    : ActivityType.STATUS_CHANGED,
                previousValue: WorkOrderStatus.OPEN,
                newValue: item.status,
                description:
                  item.resolutionSummary ??
                  `Seeded status set to ${item.status}.`,
              }),
            );
          }
        }
      }

      // Advance sequence past seeded work orders so new API-generated numbers never collide.
      await manager.query(
        `SELECT setval('work_order_number_seq', GREATEST((SELECT last_value FROM work_order_number_seq), 5), true);`,
      );
    });

    console.log("Demo seed completed successfully (PT Prima Teknik).");
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
