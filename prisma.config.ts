import { defineConfig as composer } from "@prisma/composer/config";
import { definePrismaConfig } from "@prisma/cli-engine";
import { nodeBuild } from "@prisma/composer/node/control";
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control";

export default definePrismaConfig({
  composer: composer({
    entry: "./module.mts",
    extensions: [prismaCloud({ region: "us-east-1" }), nodeBuild()],
    state: prismaState(),
  }),
});